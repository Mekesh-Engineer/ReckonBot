export type {
  GPSData,
  MotorData,
  MotorDirection,
  UltrasonicData,
  IRProximityData,
  EnvironmentData,
  BatteryData,
  GeofenceStatus,
  SystemStatus,
  TelemetrySnapshot,
  ConnectionStatus,
} from './telemetry.types';

export type {
  ControlMode,
  ControlSource,
  ActiveControllerType,
  ControlCommand,
  ControlPayload,
  ControlResponse,
  ControlManagerStatus,
  SetControlModeRequest,
  KeyboardMapping,
} from './control.types';
export {
  DEFAULT_KEY_BINDINGS,
  BT_SPP_COMMAND_MAP,
  DOMAIN_TO_BT_SPP_MAP,
} from './control.types';

export type {
  CircleZone,
  PolygonZone,
  ZoneShape,
  GeoZone,
  ZoneEvaluation,
} from './geofence.types';

export type {
  DetectionClass,
  DetectionSeverity,
  BoundingBox,
  Detection,
  DetectionFrame,
  AIHealthStatus,
} from './detection.types';
