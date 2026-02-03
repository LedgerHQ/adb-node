import { AvdManager } from '../src/avd-manager';
// We don't import CommandExecutor implementation, but for typing we can.
// But we need to mock the module.
import { CommandExecutor } from '../src/executor';

jest.mock('../src/executor');

describe('AvdManager', () => {
    let avdManager: AvdManager;
    let mockExecutorInstance: any;

    beforeEach(() => {
        // Reset mocks
        (CommandExecutor as unknown as jest.Mock).mockClear();

        avdManager = new AvdManager();
        // Grab the instance created inside AvdManager constructor
        mockExecutorInstance = (CommandExecutor as unknown as jest.Mock).mock.instances[0];
        
        // Setup default mock implementation for execute if needed
        // But individual tests usually override it.
        mockExecutorInstance.execute = jest.fn();
    });

    it('should instantiate executor with default path', () => {
        expect(CommandExecutor).toHaveBeenCalledWith('avdmanager');
    });

    it('should instantiate executor with custom path', () => {
        new AvdManager({ path: '/custom/avdmanager' });
        expect(CommandExecutor).toHaveBeenCalledWith('/custom/avdmanager');
    });

    it('should create avd with basic options', async () => {
        mockExecutorInstance.execute.mockResolvedValue('AVD created');
        
        await avdManager.createAvd({
            name: 'my-avd',
            package: 'system-images;android-30;google_apis;x86',
        });

        expect(mockExecutorInstance.execute).toHaveBeenCalledWith(
            ['create', 'avd', '--name', 'my-avd', '--package', 'system-images;android-30;google_apis;x86'],
            { input: 'no\n' }
        );
    });

    it('should create avd with all options', async () => {
        mockExecutorInstance.execute.mockResolvedValue('AVD created');
        
        await avdManager.createAvd({
            name: 'full-avd',
            package: 'pkg',
            device: 'pixel',
            tag: 'google_apis',
            abi: 'x86',
            path: '/tmp/avd',
            force: true,
            sdcard: '512M'
        });

        const expectedArgs = [
            'create', 'avd',
            '--name', 'full-avd',
            '--package', 'pkg',
            '--device', 'pixel',
            '--tag', 'google_apis',
            '--abi', 'x86',
            '--path', '/tmp/avd',
            '--force',
            '--sdcard', '512M'
        ];

        expect(mockExecutorInstance.execute).toHaveBeenCalledWith(expectedArgs, { input: 'no\n' });
    });

    it('should delete avd', async () => {
        mockExecutorInstance.execute.mockResolvedValue('deleted');
        
        await avdManager.deleteAvd('my-avd');
        
        expect(mockExecutorInstance.execute).toHaveBeenCalledWith(
            ['delete', 'avd', '--name', 'my-avd']
        );
    });

    it('should list avds', async () => {
        const output = `
Available Android Virtual Devices:
    Name: Avd1
    Path: /path/to/avd1.avd
    Target: Android 10
    
    Name: Avd2
    Path: /path/to/avd2.avd
`;
        mockExecutorInstance.execute.mockResolvedValue(output);
        
        const list = await avdManager.listAvds();
        
        expect(mockExecutorInstance.execute).toHaveBeenCalledWith(['list', 'avd']);
        expect(list).toEqual(['Avd1', 'Avd2']);
    });

    it('should get avd device', async () => {
        const output = `
Available Android Virtual Devices:
    Name: Avd1
    Path: /path/to/avd1.avd
    Target: Android 10
    Device: pixel_5
    
    Name: Avd2
    Path: /path/to/avd2.avd
    Device: pixel_xl
`;
        mockExecutorInstance.execute.mockResolvedValue(output);
        
        const device1 = await avdManager.getAvdDevice('Avd1');
        const device2 = await avdManager.getAvdDevice('Avd2');
        const device3 = await avdManager.getAvdDevice('NonExistent');
        
        expect(device1).toBe('pixel_5');
        expect(device2).toBe('pixel_xl');
        expect(device3).toBeNull();
    });
});
