// Cadastro de propriedades e principais (coleções m360_properties e m360_principals).

export type ControlledBy = 'm360' | 'nodered';
export type IrrigationMode = 'manual' | 'auto';
export type ActuatorKind = 'solenoid' | 'peristaltic' | 'pump' | 'other';

export interface ActuatorDef {
  node: number;
  child: number;
  label: string;
  kind: ActuatorKind;
  /** Tempo máximo ligado imposto pelo firmware (inventario.md §7.3); null = sem limite. */
  failsafeS: number | null;
  /** Children no mesmo grupo são exclusão mútua (MUX do Nó 99: 31–37). */
  muxGroup?: string;
  /** Canteiro irrigado, quando for válvula. */
  bed?: string;
}

export interface FlowDef {
  node: number;
  child: number;
}

export interface PropertyDef {
  /** "UF/CAR" */
  _id: string;
  uf: string;
  car: string;
  name: string;
  /** Quem automatiza a propriedade. 'nodered' = o MCP só lê (estufa 0001). */
  controlledBy: ControlledBy;
  mode: IrrigationMode;
  timezone: string;
  lat?: number;
  lon?: number;
  actuators: ActuatorDef[];
  flow: FlowDef[];
  notes?: string;
}

export type Role = 'admin' | 'operator' | 'viewer';

export interface Principal {
  _id: string;
  name: string;
  role: Role;
  /** Chaves "UF/CAR" visíveis; ["*"] = todas. */
  properties: string[];
  /** sha256 hex do token; o token em si nunca é guardado. */
  tokenHash: string;
  telegramChatId?: string;
  disabled?: boolean;
  createdAt: Date;
}
