import { KeyMapping, Hand, Finger, FingerLimitationType, FingerLimitationConfig } from '../../types';

export const createFingerLimitationConfig = (type: FingerLimitationType): FingerLimitationConfig => {
  const getRandomFinger = (fingers: Finger[]): Finger => {
    return fingers[Math.floor(Math.random() * fingers.length)]!;
  };

  const getRandomFingers = (fingers: Finger[], count: number): Finger[] => {
    const shuffled = [...fingers].sort(() => Math.random() - 0.5);
    return shuffled.slice(0, count);
  };

  const primaryFingers = [Finger.INDEX, Finger.MIDDLE, Finger.RING];
  const allFingers = [Finger.SMALL, Finger.RING, Finger.MIDDLE, Finger.INDEX];

  switch (type) {
    case FingerLimitationType.ONE_FINGER:
      return {
        type,
        leftHandFingers: [getRandomFinger(primaryFingers)],
        rightHandFingers: [getRandomFinger(primaryFingers)],
        autoRotate: true,
      };
    case FingerLimitationType.TWO_FINGERS:
      return {
        type,
        leftHandFingers: getRandomFingers(primaryFingers, 2),
        rightHandFingers: getRandomFingers(primaryFingers, 2),
        autoRotate: true,
      };
    case FingerLimitationType.THREE_FINGERS:
      return {
        type,
        leftHandFingers: primaryFingers,
        rightHandFingers: primaryFingers,
        autoRotate: false,
      };
    case FingerLimitationType.FOUR_FINGERS:
      return {
        type,
        leftHandFingers: allFingers,
        rightHandFingers: allFingers,
        autoRotate: false,
      };
    case FingerLimitationType.UNRESTRICTED:
    default:
      return {
        type,
        leftHandFingers: [...allFingers, Finger.THUMB],
        rightHandFingers: [...allFingers, Finger.THUMB],
        autoRotate: false,
      };
  }
};

export const filterKeysByFingerLimitation = (keys: KeyMapping[], config: FingerLimitationConfig): KeyMapping[] => {
  return keys.filter((key) => {
    const hand = key.properties.hand;
    const finger = key.properties.finger;

    if (hand === Hand.LEFT) {
      return config.leftHandFingers.includes(finger);
    } else if (hand === Hand.RIGHT) {
      return config.rightHandFingers.includes(finger);
    } else {
      // For keys without hand assignment (like space/thumb), include if thumb is allowed
      return config.leftHandFingers.includes(finger) || config.rightHandFingers.includes(finger);
    }
  });
};

export const getFingerLimitationLabel = (type: FingerLimitationType): string => {
  switch (type) {
    case FingerLimitationType.ONE_FINGER:
      return '👆 1 Finger per Hand';
    case FingerLimitationType.TWO_FINGERS:
      return '✌️ 2 Fingers per Hand';
    case FingerLimitationType.THREE_FINGERS:
      return '🤟 3 Fingers per Hand';
    case FingerLimitationType.FOUR_FINGERS:
      return '🖐️ 4 Fingers per Hand';
    case FingerLimitationType.UNRESTRICTED:
    default:
      return '🔓 Unrestricted';
  }
};
