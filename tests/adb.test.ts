import { Adb } from '../src/adb';
import { CommandExecutor } from '../src/executor';

// Mock the CommandExecutor class
jest.mock('../src/executor');

describe('Adb', () => {
    let adb: Adb;
    let mockExecutorInstance: any;

    beforeEach(() => {
        // Clear all mocks
        (CommandExecutor as jest.Mock).mockClear();

        adb = new Adb();
        // Get the instance of the mocked executor
        mockExecutorInstance = (CommandExecutor as jest.Mock).mock.instances[0];
    });

    it('should instantiate executor with default path', () => {
        expect(CommandExecutor).toHaveBeenCalledWith(undefined);
    });

    it('should instantiate executor with custom path', () => {
        new Adb({ path: '/bin/adb' });
        expect(CommandExecutor).toHaveBeenCalledWith('/bin/adb');
    });

    describe('listDevices', () => {
        it('should parse device list correctly', async () => {
            const output = `List of devices attached
serial1\tdevice
serial2\toffline
`;
            mockExecutorInstance.execute.mockResolvedValue(output);

            const devices = await adb.listDevices();

            expect(mockExecutorInstance.execute).toHaveBeenCalledWith(['devices']);
            expect(devices).toHaveLength(2);
            expect(devices[0]).toEqual({ id: 'serial1', status: 'device' });
            expect(devices[1]).toEqual({ id: 'serial2', status: 'offline' });
        });

        it('should handle empty device list', async () => {
            const output = `List of devices attached
`;
            mockExecutorInstance.execute.mockResolvedValue(output);

            const devices = await adb.listDevices();
            expect(devices).toHaveLength(0);
        });

        it('should get connected device clients', async () => {
             const output = `List of devices attached
serial1\tdevice
serial2\tdevice
`;
            mockExecutorInstance.execute.mockResolvedValue(output);
            
            const clients = await adb.getConnectedDevices();
            
            expect(clients).toHaveLength(2);
            expect(clients[0].serial).toBe('serial1');
            expect(clients[1].serial).toBe('serial2');
        });

        it('should get device by avd name', async () => {
             const devicesOutput = `List of devices attached
emulator-5554\tdevice
`;
            mockExecutorInstance.execute.mockResolvedValueOnce(devicesOutput)
                .mockResolvedValueOnce('MyAvdName\n'); // for getAvdName call
                
            // We need to ensure the implementation calls things in the expected order or handles specific args
             mockExecutorInstance.execute.mockImplementation(async (args: string[]) => {
                if (args[0] === 'devices') return devicesOutput;
                const cmdString = args.join(' ');
                if (cmdString.includes('ro.boot.qemu.avd_name')) {
                    return 'MyAvdName';
                }
                return '';
            });

            const device = await adb.getDeviceByAvdName('MyAvdName');
            expect(device).toBeDefined();
            expect(device?.serial).toBe('emulator-5554');
        });
    });

    describe('server commands', () => {
        it('should start server', async () => {
            mockExecutorInstance.execute.mockResolvedValue('');
            await adb.startServer();
            expect(mockExecutorInstance.execute).toHaveBeenCalledWith(['start-server']);
        });

        it('should kill server', async () => {
            mockExecutorInstance.execute.mockResolvedValue('');
            await adb.killServer();
            expect(mockExecutorInstance.execute).toHaveBeenCalledWith(['kill-server']);
        });
    });

    describe('connection commands', () => {
        it('should connect to device', async () => {
            mockExecutorInstance.execute.mockResolvedValue('connected to 192.168.1.5:5555');
            await adb.connect('192.168.1.5');
            expect(mockExecutorInstance.execute).toHaveBeenCalledWith([
                'connect',
                '192.168.1.5:5555',
            ]);
        });

        it('should connect with custom port', async () => {
            await adb.connect('192.168.1.5', 1234);
            expect(mockExecutorInstance.execute).toHaveBeenCalledWith([
                'connect',
                '192.168.1.5:1234',
            ]);
        });

        it('should disconnect all', async () => {
            await adb.disconnect();
            expect(mockExecutorInstance.execute).toHaveBeenCalledWith(['disconnect']);
        });

        it('should disconnect specific device', async () => {
            await adb.disconnect('192.168.1.5');
            expect(mockExecutorInstance.execute).toHaveBeenCalledWith([
                'disconnect',
                '192.168.1.5:5555',
            ]);
        });
    });

    describe('getDevice', () => {
        it('should return a DeviceClient', () => {
            const device = adb.getDevice('serial1');
            expect(device).toBeDefined();
            expect(device.serial).toBe('serial1');
        });
    });

    it('should execute raw command', async () => {
        mockExecutorInstance.execute.mockResolvedValue('raw output');
        const result = await adb.command(['shell', 'ls']);
        expect(mockExecutorInstance.execute).toHaveBeenCalledWith(['shell', 'ls']);
        expect(result).toBe('raw output');
    });
});
