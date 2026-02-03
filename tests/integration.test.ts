import { Adb } from '../src/adb';

// This test suite interacts with the REAL ADB instance on the host machine.
// It requires 'adb' to be in the system PATH.
describe('ADB Integration (Real System)', () => {
    let adb: Adb;

    beforeAll(() => {
        adb = new Adb();
    });

    it('should be able to run adb version', async () => {
        try {
            const versionOutput = await adb.command(['version']);
            expect(versionOutput).toContain('Android Debug Bridge version');
        } catch (error) {
            console.warn('ADB not found or failed to run. Integration tests require ADB installed.');
            throw error;
        }
    });

    it('should list devices successfully', async () => {
        const devices = await adb.listDevices();
        console.log('Integration Test - Connected Devices:', devices);
        expect(Array.isArray(devices)).toBe(true);
    });

    it('should execute shell command on device if connected', async () => {
        const devices = await adb.listDevices();
        
        if (devices.length > 0) {
            const deviceId = devices[0].id;
            const device = adb.getDevice(deviceId);
            
            // Run a simple echo command
            const output = await device.shell('echo "integration-test"');
            expect(output.trim()).toBe('integration-test');
            
            // Should also verify getting properties works
            const sdkProp = await device.getProperty('ro.build.version.sdk');
            expect(parseInt(sdkProp)).toBeGreaterThan(0);

            // Verify getProperties parsing
            const allProps = await device.getProperties();
            expect(allProps['ro.build.version.sdk']).toBeDefined();
            expect(allProps['ro.build.version.sdk']).toBe(sdkProp);
        } else {
            console.log('No devices connected. Skipping device-specific integration tests.');
        }
    });

    it('should get device properties correctly', async () => {
        const devices = await adb.listDevices();
        
        if (devices.length > 0) {
            const deviceId = devices[0].id;
            const device = adb.getDevice(deviceId);

            const properties = await device.getProperties();
            const model = properties['ro.product.model'];
            expect(model).toBeDefined(); // Use toBeDefined instead of toHaveProperty
            expect(typeof model).toBe('string');
            expect(properties['ro.build.version.release']).toBeDefined();

            // Test getAvdName
            const avdName = await device.getAvdName();
            if (avdName) {
                 console.log('AVD Name:', avdName);
                 expect(typeof avdName).toBe('string');
            }
        } else {
            console.log('No devices connected. Skipping property retrieval test.');
        }
    });
});
