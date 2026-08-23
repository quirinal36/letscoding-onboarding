import type { EditorCommand } from './commands';
import type { SceneState } from './types';

export type HistoryEventType = 'execute' | 'undo' | 'redo' | 'clear';

export interface HistoryEvent {
  type: HistoryEventType;
  command?: EditorCommand;
  canUndo: boolean;
  canRedo: boolean;
}

export type HistoryListener = (event: HistoryEvent) => void;

export interface CommandHistoryOptions {
  maxEntries?: number;
}

export class CommandHistory {
  private readonly past: EditorCommand[] = [];

  private readonly future: EditorCommand[] = [];

  private readonly listeners = new Set<HistoryListener>();

  readonly maxEntries: number;

  constructor(options: CommandHistoryOptions = {}) {
    this.maxEntries = options.maxEntries ?? 100;
    if (!Number.isInteger(this.maxEntries) || this.maxEntries < 1) {
      throw new Error('History maxEntries must be a positive integer.');
    }
  }

  get canUndo(): boolean {
    return this.past.length > 0;
  }

  get canRedo(): boolean {
    return this.future.length > 0;
  }

  get undoLabel(): string | undefined {
    return this.past[this.past.length - 1]?.label;
  }

  get redoLabel(): string | undefined {
    return this.future[this.future.length - 1]?.label;
  }

  get size(): number {
    return this.past.length;
  }

  execute(command: EditorCommand, scene: SceneState): void {
    command.execute(scene);
    this.past.push(command);
    if (this.past.length > this.maxEntries) this.past.splice(0, this.past.length - this.maxEntries);
    this.future.splice(0, this.future.length);
    this.emit('execute', command);
  }

  undo(scene: SceneState): EditorCommand | undefined {
    const command = this.past.pop();
    if (!command) return undefined;
    try {
      command.undo(scene);
      this.future.push(command);
      this.emit('undo', command);
      return command;
    } catch (error) {
      this.past.push(command);
      throw error;
    }
  }

  redo(scene: SceneState): EditorCommand | undefined {
    const command = this.future.pop();
    if (!command) return undefined;
    try {
      command.execute(scene);
      this.past.push(command);
      this.emit('redo', command);
      return command;
    } catch (error) {
      this.future.push(command);
      throw error;
    }
  }

  clear(): void {
    this.past.splice(0, this.past.length);
    this.future.splice(0, this.future.length);
    this.emit('clear');
  }

  subscribe(listener: HistoryListener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private emit(type: HistoryEventType, command?: EditorCommand): void {
    const event: HistoryEvent = { type, canUndo: this.canUndo, canRedo: this.canRedo };
    if (command) event.command = command;
    this.listeners.forEach((listener) => listener(event));
  }
}
