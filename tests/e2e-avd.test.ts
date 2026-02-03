import { AvdManager } from '../src/avd-manager';
import execa from 'execa';

// Allow 2 minutes for creation/deletion as it can be slow
jest.setTimeout(120000);

const AVD_MANAGER_PATH = process.env.AVDMANAGER_PATH || process.env.ANDROID_HOME ? `${process.env.ANDROID_HOME}/cmdline-tools/latest/bin/avdmanager` : 'avdmanager';
const SDK_MANAGER_PATH = process.env.SDKMANAGER_PATH || process.env.ANDROID_HOME ? `${process.env.ANDROID_HOME}/cmdline-tools/latest/bin/sdkmanager` : 'sdkmanager';

const TEST_AVD_NAME = `adb-node-e2e-test-${Date.now()}`;

// Helper to find any installed system image
async function getAvailableSystemImage(): Promise<string> {
    if (process.env.TEST_SYSTEM_IMAGE) return process.env.TEST_SYSTEM_IMAGE;

    try {
        const { stdout } = await execa(SDK_MANAGER_PATH, ['--list_installed']);
        // Look for lines containing 'system-images;'
        // Output format: system-images;android-34;... | Version | ...
        const match = stdout.match(/(system-images;[^|\s]+)/);
        if (match) {
            return match[1];
        }
    } catch (e) {
        console.warn('Failed to auto-detect system image via sdkmanager. Using fallback.');
    }
    // Fallback if detection fails
    return 'system-images;android-34;google_apis_playstore;arm64-v8a';
}

describe('AVD Manager E2E', () => {
    let manager: AvdManager;
    let avdCreated = false;
    let systemImage: string;

    beforeAll(async () => {
        manager = new AvdManager({ path: AVD_MANAGER_PATH });
        systemImage = await getAvailableSystemImage();
        console.log(`Using system image: ${systemImage}`);
        
        // Check if avdmanager is available
        try {
            await execa(AVD_MANAGER_PATH, ['list', 'avd']);
        } catch (e) {
            console.warn('avdmanager not found or not working. Skipping E2E tests.');
            // We can't dynamically skip describe blocks easily in Jest outside of using test.skip inside
        }
    });

    afterAll(async () => {
        // Cleanup if test failed before delete
        if (avdCreated) {
            try {
                await manager.deleteAvd(TEST_AVD_NAME);
            } catch (e) {
                console.error('Failed to cleanup test AVD', e);
            }
        }
    });

    // Wrapper to skip tests if avdmanager is missing
    const runIfAvdManager = async () => {
        try {
            await execa(AVD_MANAGER_PATH, ['list', 'avd']);
            return true;
        } catch {
            return false;
        }
    };

    it('should create, list, and delete an AVD', async () => {
        if (!(await runIfAvdManager())) {
            console.log('Skipping AVD E2E test because avdmanager is not found.');
            return;
        }

        console.log(`Creating AVD: ${TEST_AVD_NAME} with package: ${systemImage}`);
        
        try {
            await manager.createAvd({
                name: TEST_AVD_NAME,
                package: systemImage,
                device: 'pixel', // Use a generic pixel device profile if available
                force: true,
            });
            avdCreated = true;
        } catch (e: any) {
            if (e.message.includes('Package path is not valid')) {
                console.warn(`Skipping test: System image ${systemImage} is not installed.`);
                return;
            }
            throw e;
        }

        // Verify it exists in list
        const avds = await manager.listAvds();
        expect(avds).toContain(TEST_AVD_NAME);

        // Delete it
        await manager.deleteAvd(TEST_AVD_NAME);
        avdCreated = false;

        // Verify it is gone
        const avdsAfter = await manager.listAvds();
        expect(avdsAfter).not.toContain(TEST_AVD_NAME);
    });
});
