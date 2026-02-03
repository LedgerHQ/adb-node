import { DeviceClient } from '../src/device-client';
import { CommandExecutor } from '../src/executor';

jest.mock('../src/executor');

describe('DeviceClient', () => {
    let client: DeviceClient;
    let mockExecutor: jest.Mocked<CommandExecutor>;

    beforeEach(() => {
        mockExecutor = new CommandExecutor() as jest.Mocked<CommandExecutor>;
        client = new DeviceClient(mockExecutor, 'test-serial');
    });

    it('should execute basic command with serial', async () => {
        mockExecutor.execute.mockResolvedValue('ok');

        await client.execute(['param']);

        expect(mockExecutor.execute).toHaveBeenCalledWith(['-s', 'test-serial', 'param']);
    });

    it('should execute shell command', async () => {
        mockExecutor.execute.mockResolvedValue('output');

        await client.shell('ls -l');

        expect(mockExecutor.execute).toHaveBeenCalledWith(['-s', 'test-serial', 'shell', 'ls -l']);
    });

    it('should push file', async () => {
        await client.push('local.txt', '/sdcard/remote.txt');
        expect(mockExecutor.execute).toHaveBeenCalledWith([
            '-s',
            'test-serial',
            'push',
            'local.txt',
            '/sdcard/remote.txt',
        ]);
    });

    it('should pull file', async () => {
        await client.pull('/sdcard/remote.txt', 'local.txt');
        expect(mockExecutor.execute).toHaveBeenCalledWith([
            '-s',
            'test-serial',
            'pull',
            '/sdcard/remote.txt',
            'local.txt',
        ]);
    });

    it('should install apk', async () => {
        await client.install('app.apk');
        expect(mockExecutor.execute).toHaveBeenCalledWith([
            '-s',
            'test-serial',
            'install',
            'app.apk',
        ]);
    });

    it('should install apk with options', async () => {
        await client.install('app.apk', ['-r', '-g']);
        expect(mockExecutor.execute).toHaveBeenCalledWith([
            '-s',
            'test-serial',
            'install',
            '-r',
            '-g',
            'app.apk',
        ]);
    });

    it('should uninstall package', async () => {
        await client.uninstall('com.example.app');
        expect(mockExecutor.execute).toHaveBeenCalledWith([
            '-s',
            'test-serial',
            'uninstall',
            'com.example.app',
        ]);
    });

    it('should uninstall package keeping data', async () => {
        await client.uninstall('com.example.app', true);
        expect(mockExecutor.execute).toHaveBeenCalledWith([
            '-s',
            'test-serial',
            'uninstall',
            '-k',
            'com.example.app',
        ]);
    });

    it('should input keyevent', async () => {
        await client.inputKeyevent(3);
        expect(mockExecutor.execute).toHaveBeenCalledWith([
            '-s',
            'test-serial',
            'shell',
            'input keyevent 3',
        ]);
    });

    it('should input text with escaping', async () => {
        await client.inputText('hello world');
        expect(mockExecutor.execute).toHaveBeenCalledWith([
            '-s',
            'test-serial',
            'shell',
            'input text hello%sworld',
        ]);
    });

    it('should get all properties', async () => {
        const output = `
[ro.product.model]: [Generic Android]
[ro.build.version.release]: [11]
[sys.boot_completed]: [1]
`;
        mockExecutor.execute.mockResolvedValue(output);

        const props = await client.getProperties();

        expect(mockExecutor.execute).toHaveBeenCalledWith(['-s', 'test-serial', 'shell', 'getprop']);
        expect(props).toEqual({
            'ro.product.model': 'Generic Android',
            'ro.build.version.release': '11',
            'sys.boot_completed': '1',
        });
    });

    it('should get specific property', async () => {
        mockExecutor.execute.mockResolvedValue('11\n');
        
        const value = await client.getProperty('ro.build.version.release');
        
        expect(mockExecutor.execute).toHaveBeenCalledWith([
            '-s', 
            'test-serial', 
            'shell', 
            'getprop ro.build.version.release'
        ]);
        expect(value).toBe('11');
    });

    it('should get device model', async () => {
        mockExecutor.execute.mockResolvedValue('Pixel 6\n');
        
        const model = await client.getModel();
        
        expect(mockExecutor.execute).toHaveBeenCalledWith([
            '-s', 
            'test-serial', 
            'shell', 
            'getprop ro.product.model'
        ]);
        expect(model).toBe('Pixel 6');
    });

    it('should get avd name', async () => {
        mockExecutor.execute.mockResolvedValue('MyAvd\n');
        
        const avd = await client.getAvdName();
        
        expect(mockExecutor.execute).toHaveBeenCalledWith([
            '-s', 
            'test-serial', 
            'shell', 
            'getprop ro.boot.qemu.avd_name'
        ]);
        expect(avd).toBe('MyAvd');
    });
});

