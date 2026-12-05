export interface ActivityLogDTO {
  id: number;
  action: string;
  entityType: string;
  entityId: number;
  oldValue: string | null;
  newValue: string | null;
  actorUsername: string | null;
  timestamp: string;
}
