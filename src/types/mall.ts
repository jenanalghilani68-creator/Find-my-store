export type FloorId = 'G' | 'L1';

export type ShopCategory =
  | 'Fashion'
  | 'Fragrance & Beauty'
  | 'Dining & Café'
  | 'Electronics'
  | 'Home & Gifts'
  | 'Jewellery & Watches'
  | 'Services & Leisure';

export type WingName =
  | 'North Atrium'
  | 'East Promenade'
  | 'West Gallery'
  | 'South Terrace'
  | 'Central Court';

export interface MapRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface Shop {
  id: string;
  name: string;
  unit: string;
  floor: FloorId;
  wing: WingName;
  category: ShopCategory;
  description: string;
  hours: string;
  nearLandmark: string;
  nodeId: string;
  rect: MapRect;
  keywords: string[];
  featured?: boolean;
  labelShort?: string;
}

export interface Landmark {
  id: string;
  name: string;
  shortName: string;
  floor: FloorId;
  wing: WingName;
  nodeId: string;
  kind: 'entrance' | 'atrium' | 'lift' | 'escalator' | 'desk' | 'court';
  x: number;
  y: number;
}

export interface AmenityMarker {
  id: string;
  label: string;
  floor: FloorId;
  x: number;
  y: number;
  kind: 'restroom' | 'prayer' | 'escalator' | 'lift' | 'atm';
}

export interface MapNode {
  id: string;
  floor: FloorId;
  x: number;
  y: number;
  label?: string;
  isConnector?: boolean;
  connectorKind?: 'escalator' | 'lift';
}

export interface MapEdge {
  from: string;
  to: string;
  distanceMeters: number;
  isVertical?: boolean;
  connectorLabel?: string;
}

export interface WaypointLocation {
  id: string;
  name: string;
  floor: FloorId;
  nodeId: string;
  unit?: string;
  wing: WingName;
  kind: 'shop' | 'landmark';
}

export interface FloorRouteSegment {
  floor: FloorId;
  points: { x: number; y: number }[];
}

export interface RouteStep {
  id: string;
  floor: FloorId;
  instruction: string;
  detail?: string;
  isFloorChange?: boolean;
}

export interface ComputedRoute {
  start: WaypointLocation;
  destination: WaypointLocation;
  nodeIds: string[];
  segments: FloorRouteSegment[];
  totalMeters: number;
  estimatedMinutes: number;
  usesFloorChange: boolean;
  connectorUsed?: string;
  shopsAlongRoute: Shop[];
  steps: RouteStep[];
}

export interface AssistantActionShop {
  shop: Shop;
  reason?: string;
}

export interface AssistantMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  timestamp: string;
  shops?: AssistantActionShop[];
  suggestedRoute?: {
    startId: string;
    destinationId: string;
    startLabel: string;
    destinationLabel: string;
  };
  quickReplies?: string[];
  isNoResult?: boolean;
}
