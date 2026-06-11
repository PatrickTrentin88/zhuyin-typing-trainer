export enum Hand {
  LEFT = 'LEFT',
  RIGHT = 'RIGHT',
}

export enum Finger {
  THUMB = 'THUMB',
  INDEX = 'INDEX',
  MIDDLE = 'MIDDLE',
  RING = 'RING',
  SMALL = 'SMALL',
}

export enum Position {
  CENTER = 'CENTER',
  SIDE = 'SIDE',
}

export enum Row {
  NUMBER = 'NUMBER',
  TOP = 'TOP',
  HOME = 'HOME',
  BOTTOM = 'BOTTOM',
}

export enum Type {
  PHONEME = 'PHONEME',
  TONE = 'TONE',
}

interface KeyProperties {
  hand?: Hand;
  finger: Finger;
  position: Position;
  row?: Row;
  type: Type;
}

export interface KeyMapping {
  key: string;
  zhuyin: string;
  properties: KeyProperties;
}

export enum FingerLimitationType {
  ONE_FINGER = 'ONE_FINGER',
  TWO_FINGERS = 'TWO_FINGERS',
  THREE_FINGERS = 'THREE_FINGERS',
  FOUR_FINGERS = 'FOUR_FINGERS',
  UNRESTRICTED = 'UNRESTRICTED',
}

export interface FingerLimitationConfig {
  type: FingerLimitationType;
  leftHandFingers: Finger[];
  rightHandFingers: Finger[];
  autoRotate: boolean;
}
