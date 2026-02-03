import execa from 'execa';

export class CommandExecutor {
    constructor(private binPath: string = 'adb') {}

    /**
     * Executes a command.
     * @param args The arguments to pass to the command.
     * @param options Optional exec settings.
     * @returns The standard output of the command.
     */
    public async execute(args: string[], options: execa.Options = {}): Promise<string> {
        try {
            const { stdout } = await execa(this.binPath, args, {
                ...options,
            });
            return stdout;
        } catch (error: any) {
            // execa errors are already descriptive, but we can wrap them if needed
            // or just let them propagate. The user previously wanted "ADB command failed" prefix.
            // We'll keep the prefix format but use the binPath
            const binName = this.binPath.split('/').pop() || this.binPath;
            throw new Error(`${binName} command failed: ${this.binPath} ${args.join(' ')}\n${error.message}`);
        }
    }
}
