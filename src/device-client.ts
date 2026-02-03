import { CommandExecutor } from './executor';

export class DeviceClient {
    constructor(
        private executor: CommandExecutor,
        public readonly serial: string,
    ) {}

    /**
     * Executes an adb command targeting this specific device.
     */
    public async execute(args: string[]): Promise<string> {
        return this.executor.execute(['-s', this.serial, ...args]);
    }

    /**
     * Executes a shell command on the device.
     */
    public async shell(command: string): Promise<string> {
        // Simple shell execution.
        // Note: For complex shell commands with pipes/redirection, quoting might be needed.
        // But simply passing it as an arg often works for simple cases.
        return this.execute(['shell', command]);
    }

    /**
     * Gets all device properties (adb shell getprop).
     */
    public async getProperties(): Promise<Record<string, string>> {
        const output = await this.shell('getprop');
        const properties: Record<string, string> = {};
        const lines = output.split('\n');

        const regex = /^\[(.*)\]: \[(.*)\]$/;

        for (const line of lines) {
            const match = line.trim().match(regex);
            if (match) {
                properties[match[1]] = match[2];
            }
        }

        return properties;
    }

    /**
     * Gets a specific device property.
     * @param key The property key (e.g. ro.build.version.release).
     */
    public async getProperty(key: string): Promise<string> {
        return (await this.shell(`getprop ${key}`)).trim();
    }

    /**
     * Gets the device model name.
     */
    public async getModel(): Promise<string> {
        return this.getProperty('ro.product.model');
    }

    /**
     * Gets the AVD name (emulators only).
     */
    public async getAvdName(): Promise<string> {
        return this.getProperty('ro.boot.qemu.avd_name');
    }

    /**
     * Push a file to the device.
     */
    public async push(localPath: string, remotePath: string): Promise<string> {
        return this.execute(['push', localPath, remotePath]);
    }

    /**
     * Pull a file from the device.
     */
    public async pull(remotePath: string, localPath: string): Promise<string> {
        return this.execute(['pull', remotePath, localPath]);
    }

    /**
     * Install an APK.
     * @param apkPath Path to the APK file.
     * @param options flags for install command (e.g. -r, -t).
     */
    public async install(apkPath: string, options: string[] = []): Promise<string> {
        return this.execute(['install', ...options, apkPath]);
    }

    /**
     * Uninstall a package.
     * @param packageName The package name to uninstall.
     * @param keepData If true, adds -k flag to keep data.
     */
    public async uninstall(packageName: string, keepData: boolean = false): Promise<string> {
        const args = ['uninstall'];
        if (keepData) {
            args.push('-k');
        }
        args.push(packageName);
        return this.execute(args);
    }

    /**
     * Send a key event to the device.
     * @param keycode The key code to send (e.g., 3 for HOME, 4 for BACK).
     */
    public async inputKeyevent(keycode: number | string): Promise<string> {
        return this.shell(`input keyevent ${keycode}`);
    }

    /**
     * Send text input to the device.
     */
    public async inputText(text: string): Promise<string> {
        // Escaping spaces is important for input text
        const escapedText = text.replace(/\s/g, '%s');
        return this.shell(`input text ${escapedText}`);
    }
}
