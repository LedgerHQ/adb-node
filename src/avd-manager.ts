import { CommandExecutor } from './executor';

export interface AvdManagerOptions {
    path?: string;
}

export interface CreateAvdOptions {
    name: string;
    package: string;
    device?: string;
    tag?: string;
    abi?: string;
    path?: string;
    force?: boolean;
    sdcard?: string;
}

export class AvdManager {
    private executor: CommandExecutor;

    constructor(options: AvdManagerOptions = {}) {
        this.executor = new CommandExecutor(options.path || 'avdmanager');
    }

    /**
     * Creates a new Android Virtual Device (AVD).
     */
    public async createAvd(options: CreateAvdOptions): Promise<string> {
        const args = ['create', 'avd', '--name', options.name, '--package', options.package];

        if (options.device) args.push('--device', options.device);
        if (options.tag) args.push('--tag', options.tag);
        if (options.abi) args.push('--abi', options.abi);
        if (options.path) args.push('--path', options.path);
        if (options.force) args.push('--force');
        if (options.sdcard) args.push('--sdcard', options.sdcard);

        // input: 'no\n' answers the "create custom hardware profile" prompt with No.
        return this.executor.execute(args, { input: 'no\n' });
    }

    /**
     * Deletes an AVD.
     */
    public async deleteAvd(name: string): Promise<string> {
        return this.executor.execute(['delete', 'avd', '--name', name]);
    }

    /**
     * Lists available AVDs.
     * Tries to parse the output of `avdmanager list avd`.
     */
    public async listAvds(): Promise<string[]> {
        const output = await this.executor.execute(['list', 'avd']);
        const avds: string[] = [];
        const lines = output.split('\n');
        
        // Regex to match "    Name: <name>"
        const nameRegex = /^\s+Name:\s+(.+)$/;

        for (const line of lines) {
            const match = line.match(nameRegex);
            if (match) {
                avds.push(match[1].trim());
            }
        }
        return avds;
    }

    /**
     * Gets the device name for a specific AVD.
     * @param avdName The name of the AVD.
     * @returns The device name or null if not found.
     */
    public async getAvdDevice(avdName: string): Promise<string | null> {
        const output = await this.executor.execute(['list', 'avd']);
        const lines = output.split('\n');
        
        let inTargetAvd = false;

        for (const line of lines) {
            const nameMatch = line.match(/^\s+Name:\s+(.+)$/);
            if (nameMatch) {
                const currentName = nameMatch[1].trim();
                if (currentName === avdName) {
                    inTargetAvd = true;
                } else {
                    inTargetAvd = false;
                }
                continue;
            }

            if (inTargetAvd) {
                const deviceMatch = line.match(/^\s+Device:\s+(.+)$/);
                if (deviceMatch) {
                    return deviceMatch[1].trim();
                }
            }
        }
        return null;
    }
}
