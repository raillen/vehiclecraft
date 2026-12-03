import type { Diagnostic } from '../model/assets/contract';

export interface CommandInputSchemaField {
  readonly name: string;
  readonly type: 'string' | 'number' | 'boolean' | 'object' | 'array' | 'unknown';
  readonly required: boolean;
  readonly description: string;
}

export interface CommandInputSchema {
  readonly description: string;
  readonly fields: readonly CommandInputSchemaField[];
}

export interface CommandResult<TData = unknown> {
  readonly ok: boolean;
  readonly command: string;
  readonly data: TData | null;
  readonly diagnostics: readonly Diagnostic[];
}

export interface CommandDefinition<TInput = unknown, TOutput = unknown> {
  readonly name: string;
  readonly summary: string;
  readonly inputSchema: CommandInputSchema;
  readonly execute: (input: TInput) => CommandResult<TOutput>;
}

export interface CommandRegistry {
  register<TInput, TOutput>(definition: CommandDefinition<TInput, TOutput>): void;
  list(): readonly {
    readonly name: string;
    readonly summary: string;
    readonly inputSchema: CommandInputSchema;
  }[];
  has(name: string): boolean;
  dispatch<TOutput = unknown>(name: string, input?: unknown): CommandResult<TOutput>;
}

export function createCommandRegistry(): CommandRegistry {
  const commands = new Map<string, CommandDefinition<unknown, unknown>>();

  return {
    register<TInput, TOutput>(definition: CommandDefinition<TInput, TOutput>): void {
      if (commands.has(definition.name)) {
        throw new Error(`Command "${definition.name}" is already registered.`);
      }
      commands.set(definition.name, definition as CommandDefinition<unknown, unknown>);
    },

    list() {
      return Array.from(commands.values()).map((cmd) => ({
        name: cmd.name,
        summary: cmd.summary,
        inputSchema: cmd.inputSchema,
      }));
    },

    has(name: string): boolean {
      return commands.has(name);
    },

    dispatch<TOutput = unknown>(name: string, input?: unknown): CommandResult<TOutput> {
      const command = commands.get(name);
      if (!command) {
        return {
          ok: false,
          command: name,
          data: null,
          diagnostics: [
            {
              code: 'COMMAND_NOT_FOUND',
              severity: 'error',
              path: 'command',
              message: `Unknown command "${name}".`,
            },
          ],
        };
      }
      return command.execute(input) as CommandResult<TOutput>;
    },
  };
}
