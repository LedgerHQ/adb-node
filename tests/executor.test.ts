import { CommandExecutor } from '../src/executor';
import execa from 'execa';

jest.mock('execa');

describe('CommandExecutor', () => {
    let executor: CommandExecutor;
    const mockedExeca = execa as unknown as jest.Mock;

    beforeEach(() => {
        executor = new CommandExecutor();
        mockedExeca.mockClear();
    });

    it('should execute command successfully', async () => {
        // Mock successful execution
        mockedExeca.mockResolvedValue({ stdout: 'command output' });

        const result = await executor.execute(['devices']);

        expect(result).toBe('command output');
        expect(mockedExeca).toHaveBeenCalledWith('adb', ['devices'], {});
    });

    it('should use custom adb path', async () => {
        executor = new CommandExecutor('/custom/adb');

        mockedExeca.mockResolvedValue({ stdout: 'ok' });

        await executor.execute(['devices']);

        expect(mockedExeca).toHaveBeenCalledWith(
            '/custom/adb',
            expect.any(Array),
            expect.any(Object),
        );
    });

    it('should throw error when command fails', async () => {
        const error = new Error('Command failed');
        mockedExeca.mockRejectedValue(error);

        await expect(executor.execute(['fail'])).rejects.toThrow('adb command failed');
    });
});

