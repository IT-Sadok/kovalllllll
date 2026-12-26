// ─── Auth ────────────────────────────────────────────────────────────────────
// What GET /users/me returns. The token itself is never exposed to the browser.
export interface CurrentUser {
  id: string;
  email: string;
  roles: string[];
}

export type UserRole = 'Admin' | 'User';

export interface AuthUser {
  id: string;
  email: string;
  role: UserRole;
}

// ─── Products ─────────────────────────────────────────────────────────────────
export interface ProductAttribute {
  name: string;
  value: string;
}

export interface Image {
  id: string;
  url: string;
  fileName: string;
  uploadedAt: string;
  isPrimary: boolean;
}

export interface Product {
  id: string;
  name: string;
  price: number;
  category: ProductCategory;
  manufacturer?: string | null;
  weightGrams?: number | null;
  groupId?: string | null;
  variantName?: string | null;
  sourceUrl?: string | null;
  needsReview?: boolean;
  stockQuantity: number;
  averageRating?: number | null;
  reviewCount: number;
  attributes: ProductAttribute[];
  images?: Image[];
  spec?: ComponentSpec | null;
  group?: ProductGroup | null;
  matchedSpecs?: string[];
}

export interface ProductVariant {
  id: string;
  variantName?: string | null;
  price: number;
  stockQuantity: number;
}

export interface ProductGroup {
  id: string;
  name: string;
  variantCount: number;
  minPrice: number;
  maxPrice: number;
  totalStock: number;
  variants?: ProductVariant[] | null;
}

// ─── Reviews ──────────────────────────────────────────────────────────────────
export interface Review {
  id: string;
  rating: number;
  text?: string | null;
  author: string;
  isDemo: boolean;
  createdAt: string;
  editedAt?: string | null;
}

export interface SupportProduct {
  id: string;
  name: string;
  price: number;
  imageUrl?: string | null;
  isAvailable: boolean;
}

export interface SupportOrder {
  id: string;
  status: OrderStatus;
  totalPrice: number;
  createdAt: string;
}

export interface SupportBuild {
  name?: string | null;
  items: SavedBuildItem[];
}

/** What is about to be sent together with a message. */
export type ChatAttachment =
  | { kind: 'build'; name?: string; items: BuildItem[] }
  | { kind: 'order'; order: Order }
  | { kind: 'product'; product: Product };

export interface SupportMessage {
  id: string;
  fromAdmin: boolean;
  text: string;
  product?: SupportProduct | null;
  order?: SupportOrder | null;
  build?: SupportBuild | null;
  createdAt: string;
  adminEmail?: string | null;
}

export interface SupportChat {
  customerEmail: string;
  isClosed: boolean;
  unreadCount: number;
  messages: SupportMessage[];
  assignedToEmail?: string | null;
  closedByEmail?: string | null;
  customerId?: string | null;
}

/** Waiting: the customer wrote last. Answered: an admin wrote last. */
export type SupportConversationState = 'Waiting' | 'Answered' | 'Closed';

export interface SupportConversation {
  id: string;
  customerEmail: string;
  isClosed: boolean;
  unreadCount: number;
  lastMessage: string;
  lastMessageFromAdmin: boolean;
  lastMessageAt: string;
  assignedToEmail?: string | null;
}

export interface SupportMessageSent {
  conversationId: string;
  customerEmail: string;
  fromAdmin: boolean;
  text: string;
}

export interface MyReview {
  canReview: boolean;
  review?: Review | null;
}

// ─── Component specs ──────────────────────────────────────────────────────────
export const COMPONENT_TYPES = [
  'Frame', 'Motor', 'Propeller', 'FlightController', 'Esc', 'Stack',
  'Battery', 'VideoTransmitter', 'Camera', 'Receiver', 'Antenna', 'Radio',
] as const;
export type ComponentType = typeof COMPONENT_TYPES[number];

export const OTHER_CATEGORIES = ['Goggles', 'Charger', 'Tool', 'ReadyToFly', 'Accessory'] as const;
export const PRODUCT_CATEGORIES = [...COMPONENT_TYPES, ...OTHER_CATEGORIES] as const;
export type ProductCategory = typeof PRODUCT_CATEGORIES[number];

export const MOUNT_PATTERNS = ['M9x9', 'M12x12', 'M16x16', 'M19x19', 'M20x20', 'M25_5x25_5', 'M30_5x30_5'] as const;
export type MountPattern = typeof MOUNT_PATTERNS[number];

export const VIDEO_SYSTEMS = ['Analog', 'DjiO3', 'DjiO4', 'Walksnail', 'HdZero', 'ArtLynk'] as const;
export type VideoSystem = typeof VIDEO_SYSTEMS[number];

export const BATTERY_CONNECTORS = ['Xt30', 'Xt60', 'Xt90', 'Xt150', 'Ec5', 'Bt20', 'Ph20'] as const;
export type BatteryConnector = typeof BATTERY_CONNECTORS[number];

export const RF_CONNECTORS = ['Ufl', 'Mmcx', 'Sma', 'RpSma', 'Ipex4', 'Mcx'] as const;
export type RfConnector = typeof RF_CONNECTORS[number];

export const ANTENNA_PURPOSES = ['Video', 'RadioControl'] as const;
export type AntennaPurpose = typeof ANTENNA_PURPOSES[number];

export const RECEIVER_PROTOCOLS = ['ExpressLrs', 'Crossfire', 'Tracer', 'Ghost', 'FrSky'] as const;
export const RADIO_PROTOCOLS = [...RECEIVER_PROTOCOLS, 'MultiProtocol'] as const;
export type RadioProtocol = typeof RADIO_PROTOCOLS[number];

export const RADIO_BANDS = ['Band24GHz', 'Band900MHz'] as const;
export type RadioBand = typeof RADIO_BANDS[number];

export type ComponentSpec =
  | { type: 'Frame'; maxPropSizeInch: number; fcMountPatterns: MountPattern[]; motorMountPatterns: MountPattern[]; cameraWidthMm: number | null }
  | { type: 'Motor'; statorSize: string; kv: number; mountPattern: MountPattern; minCells: number; maxCells: number; maxCurrentA: number | null; shaftMm: number | null; maxThrustGrams?: number | null }
  | { type: 'Propeller'; diameterInch: number; pitchInch: number | null; bladeCount: number | null; hubSizesMm: number[] }
  | { type: 'FlightController'; mountPatterns: MountPattern[]; minCells: number; maxCells: number }
  | { type: 'Esc'; mountPatterns: MountPattern[]; minCells: number; maxCells: number; continuousCurrentA: number | null; batteryConnector: BatteryConnector | null }
  | { type: 'Battery'; cells: number; capacityMah: number; cRating: number | null; connector: BatteryConnector }
  | { type: 'VideoTransmitter'; videoSystem: VideoSystem; antennaConnector: RfConnector | null; mountPatterns: MountPattern[]; includesCamera: boolean }
  | { type: 'Camera'; videoSystem: VideoSystem; widthMm: number | null }
  | { type: 'Receiver'; protocol: RadioProtocol; bands: RadioBand[] }
  | { type: 'Antenna'; connector: RfConnector; purpose: AntennaPurpose | null }
  | { type: 'Stack'; mountPatterns: MountPattern[]; minCells: number; maxCells: number; continuousCurrentA: number | null; batteryConnector: BatteryConnector | null }
  | { type: 'Radio'; protocol: RadioProtocol; bands: RadioBand[] };

export interface PagedResult<T> {
  items: T[];
  totalCount: number;
  page: number;
  pageSize: number;
}

export interface ApiError {
  code: string;
  field?: string | null;
  message: string;
}

export interface ApiPagination {
  pageNumber: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
}

export interface ApiResponse<T = undefined> {
  success: boolean;
  errors: ApiError[];
  data?: T;
  pagination?: ApiPagination | null;
}

export type ProductSort = 'Popular' | 'TopRated' | 'Name' | 'PriceAsc' | 'PriceDesc';

export type ProductDataFilter = 'NoWeight' | 'NoThrust' | 'Edited';

export interface ProductFilters {
  page?: number;
  pageSize?: number;
  name?: string;
  minPrice?: number | '';
  maxPrice?: number | '';
  category?: ProductCategory;
  collapseVariants?: boolean;
  manufacturer?: string;
  inStock?: boolean;
  needsReview?: boolean;
  data?: ProductDataFilter;
  sort?: ProductSort;
  cells?: number;
  mountPattern?: MountPattern;
  videoSystem?: VideoSystem;
  kvMin?: number;
  kvMax?: number;
  propSizeInch?: number;
  capacityMin?: number;
  capacityMax?: number;
  batteryConnector?: BatteryConnector;
  protocol?: RadioProtocol;
  rfConnector?: RfConnector;
  antennaPurpose?: AntennaPurpose;
  compatibleWith?: string[];
  kitsReplaceCamera?: boolean;
  matchWith?: string[];
  worksWith?: string;
}

// ─── Cart ─────────────────────────────────────────────────────────────────────
export interface CartItem {
  cartId: string;
  productId: string;
  productName: string;
  productImageUrl?: string;
  quantity: number;
  price: number;
  stockQuantity: number;
}

export interface Cart {
  userId: string;
  cartItems: CartItem[];
  totalPrice: number;
  createdAt: string;
}

export interface CreateCartItem {
  productId: string;
  quantity: number;
}

// ─── Orders ───────────────────────────────────────────────────────────────────
// Backend enum: New=0, Paid=1, Sent=2, Completed=3, Cancelled=4
export type OrderStatus = 0 | 1 | 2 | 3 | 4;

export const OrderStatusLabel: Record<OrderStatus, string> = {
  0: 'New',
  1: 'Paid',
  2: 'Sent',
  3: 'Completed',
  4: 'Cancelled',
};

export interface PaymentSession {
  url: string | null;
  isPaid: boolean;
}

export interface OrderItem {
  productId: string;
  orderId: string;
  productName: string;
  productImageUrl?: string;
  quantity: number;
  price: number;
}

export interface ShippingDetails {
  fullName: string;
  addressLine1: string;
  addressLine2: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  phoneNumber: string;
}

export interface Order {
  id: string;
  userId: string;
  userEmail: string;
  status: OrderStatus;
  orderItems: OrderItem[];
  totalPrice: number;
  shippingDetails: string; // JSON string — parse via JSON.parse(order.shippingDetails) as ShippingDetails
  createdAt: string;
  paymentDueAt: string;
  paidAt?: string | null;
  sentAt?: string | null;
  completedAt?: string | null;
  refundedAt?: string | null;
  carrier?: string | null;
  trackingNumber?: string | null;
}

/** Both fields are filled in or both are empty. */
export interface OrderTrackingDetails {
  carrier: string;
  trackingNumber: string;
}

/** Orders that are still in progress. */
export interface OrderCounts {
  new: number;
  paid: number;
  sent: number;
}

// ─── Warehouse ────────────────────────────────────────────────────────────────
export interface Warehouse {
  name: string;
  createdAt: string;
}

export interface WarehouseItem {
  id: string;
  warehouseId: string;
  productId: string;
  productName: string;
  productImageUrl?: string | null;
  /** Free to sell. */
  quantity: number;
  /** In new and paid orders, so still on the shelf. */
  inOrders: number;
}

export type StockLevel = 'Out' | 'Low';

export interface StockCounts {
  out: number;
  low: number;
}

export type AdminStockReason = 'Delivery' | 'Correction' | 'DamagedOrLost';
export type StockChangeReason = AdminStockReason | 'OrderPlaced' | 'OrderCancelled';

export interface StockChange {
  id: string;
  change: number;
  quantityAfter: number;
  reason: StockChangeReason;
  orderId?: string | null;
  /** The customer's name for an order, the admin's email for a manual change. */
  person?: string | null;
  createdAt: string;
}

// ─── Request models ───────────────────────────────────────────────────────────
export interface CreateProductRequest {
  name: string;
  price: number;
  category: ProductCategory;
  manufacturer?: string;
  weightGrams?: number;
  spec?: ComponentSpec;
  attributes?: ProductAttribute[];
}

export interface UpdateProductRequest {
  name?: string;
  price?: number;
  category?: ProductCategory;
  manufacturer?: string;
  /** Zero clears the weight. */
  weightGrams?: number;
  spec?: ComponentSpec;
  attributes?: ProductAttribute[];
}

export interface ProductForEdit {
  product: Product;
  /** What the source shop has for the values an admin changed, by field: "price", "spec.kv" or a whole "spec". */
  importedValues: Record<string, unknown>;
}

// ─── Imports ──────────────────────────────────────────────────────────────────
export type ImportRunStatus = 'Queued' | 'Running' | 'Succeeded' | 'Failed';

export interface ImportRun {
  id: string;
  source: string;
  status: ImportRunStatus;
  createdAt: string;
  startedAt?: string | null;
  finishedAt?: string | null;
  added: number;
  updated: number;
  skipped: number;
  needsReview: number;
  failed: number;
  error?: string | null;
}

// ─── Overview ─────────────────────────────────────────────────────────────────
export interface DailySales {
  dayStart: string;
  total: number;
  orderCount: number;
}

export interface Overview {
  newOrders: number;
  paidOrders: number;
  sentOrders: number;
  waitingConversations: number;
  longestWaitingSince?: string | null;
  productsWithoutSpec: number;
  outOfStockProducts: number;
  sales: DailySales[];
  latestOrders: Order[];
  lastImport?: ImportRun | null;
}

// ─── Builds ───────────────────────────────────────────────────────────────────
export interface BuildItem {
  productId: string;
  quantity: number;
}

export type IssueSeverity = 'Error' | 'Warning' | 'Info';

export interface CompatibilityIssue {
  severity: IssueSeverity;
  code: string;
  message: string;
  productIds: string[];
}

export interface BuildWeight {
  dryGrams: number;
  allUpGrams: number | null;
  thrustToWeight: number | null;
  isComplete: boolean;
  missingWeightProductIds: string[];
}

export interface BuildCheck {
  isValid: boolean;
  totalPrice: number;
  weight: BuildWeight;
  issues: CompatibilityIssue[];
}

export interface SavedBuildItem {
  productId: string;
  productName: string;
  category: ProductCategory;
  price: number;
  quantity: number;
  imageUrl?: string | null;
  isAvailable: boolean;
}

export interface SavedBuild {
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
  totalPrice: number;
  items: SavedBuildItem[];
}
