import { CommandExecutor } from './executor';
import { Device, AdbOptions } from './types';
import { DeviceClient } from './device-client';

export class Adb {
    private executor: CommandExecutor;

    constructor(options: AdbOptions = {}) {
        this.executor = new CommandExecutor(options.path);
    }

    public getDevice(serial: string): DeviceClient {
        return new DeviceClient(this.executor, serial);
    }

    /**
     * Gets a map of DeviceClients for all connected devices.
     */
    public async getConnectedDevices(): Promise<DeviceClient[]> {
        const devices = await this.listDevices();
        return devices.map((d) => this.getDevice(d.id));
    }

    /**
     * Finds a device by its AVD name (for emulators).
     */
    public async getDeviceByAvdName(name: string): Promise<DeviceClient | undefined> {
        const devices = await this.getConnectedDevices();
        for (const device of devices) {
            try {
                const avd = await device.getAvdName();
                if (avd === name) {
                    return device;
                }
            } catch (e) {
                // Ignore errors
            }
        }
        return undefined;
    }

    /**
     * Lists all connected devices.
     */
    public async listDevices(): Promise<Device[]> {
        const output = await this.executor.execute(['devices']);
        const lines = output.split('\n');
        const devices: Device[] = [];

        // Skip the first line "List of devices attached"
        for (let i = 1; i < lines.length; i++) {
            const line = lines[i].trim();
            if (!line) continue;

            const [id, status] = line.split(/\s+/);
            devices.push({ id, status });
        }

        return devices;
    }

    /**
     * Execute a raw command with custom arguments
     */
    public async command(args: string[]): Promise<string> {
        return this.executor.execute(args);
    }

    /**
     * Connects to a device via TCP/IP.
     */
    public async connect(host: string, port: number = 5555): Promise<string> {
        return this.executor.execute(['connect', `${host}:${port}`]);
    }

    /**
     * Disconnects from a TCP/IP device.
     */
    public async disconnect(host?: string, port?: number): Promise<string> {
        if (host) {
            return this.executor.execute(['disconnect', `${host}:${port || 5555}`]);
        }
        return this.executor.execute(['disconnect']);
    }

    /**
     * Kills the ADB server.
     */
    public async killServer(): Promise<string> {
        return this.executor.execute(['kill-server']);
    }

    /**
     * Starts the ADB server.
     */
    public async startServer(): Promise<string> {
        return this.executor.execute(['start-server']);
    }
}
