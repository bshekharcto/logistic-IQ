// ─── ADNOC LogistiQ — Type Definitions ─────────────────────────────────────
// Derived from adnoc_logistiq_demo_seed_v3.json data_dictionary

export interface Metadata {
  snapshot: string;
  dataset_name: string;
  version: string;
  timezone: string;
}

export interface Location {
  location_id: string;
  name: string;
  short_name: string;
  type: string;
  region: string;
  onshore_offshore: 'onshore' | 'offshore';
  lat: number;
  lon: number;
  operational_role?: string;
  public_fact?: string;
  source_url?: string;
}

export interface Customer {
  customer_id: string;
  name: string;
  short_name?: string;
  type?: string;
}

export interface Supplier {
  supplier_id: string;
  name: string;
  type?: string;
}

export interface User {
  user_id: string;
  name: string;
  role: string;
  email?: string;
  persona_id?: string;
  avatar_initials?: string;
  avatar_color?: string;
}

export interface Persona {
  persona_id: string;
  name: string;
  primary_goal?: string;
  typical_device?: string;
  landing_page?: string;
  avatar_initials?: string;
  avatar_color?: string;
}

export interface PersonaPermission {
  persona_id: string;
  module: string;
  can_view: boolean;
  can_edit: boolean;
  can_approve: boolean;
}

export interface Material {
  material_id: string;
  name: string;
  category?: string;
  unit?: string;
  weight_per_unit_kg?: number;
  hazmat?: boolean;
}

export interface CCU {
  ccu_id: string;
  ccu_type?: string;
  status: string;
  current_location_id?: string;
  swl_kg?: number;
  tare_kg?: number;
  lifting_cert_expiry?: string;
  last_inspection_date?: string;
  owner_supplier_id?: string;
  notes?: string;
}

export interface Demand {
  demand_id: string;
  customer_id?: string;
  destination_location_id?: string;
  required_date?: string;
  requested_date?: string;
  status: string;
  priority?: string;
  notes?: string;
  created_by_user_id?: string;
  created_at?: string;
}

export interface DemandLine {
  demand_line_id: string;
  demand_id: string;
  material_id?: string;
  quantity?: number;
  estimated_weight_kg?: number;
  ccu_id?: string;
  notes?: string;
}

export interface VesselClass {
  vessel_class_id: string;
  name: string;
  deck_area_m2?: number;
  max_cargo_tonnes?: number;
  icon?: string;
}

export interface Vessel {
  vessel_id: string;
  name: string;
  vessel_class_id?: string;
  home_base_location_id?: string;
  flag?: string;
  status?: string;
  max_cargo_tonnes?: number;
  deck_area_m2?: number;
  current_lat?: number;
  current_lon?: number;
}

export interface Manifest {
  manifest_id: string;
  origin_location_id?: string;
  destination_location_id?: string;
  vessel_id?: string;
  status: string;
  planned_departure?: string;
  planned_arrival?: string;
  total_cargo_tonnes?: number;
  created_by_user_id?: string;
  notes?: string;
}

export interface ManifestLine {
  manifest_line_id: string;
  manifest_id: string;
  demand_line_id?: string;
  ccu_id?: string;
  material_id?: string;
  quantity?: number;
  weight_kg?: number;
}

export interface Voyage {
  voyage_id: string;
  manifest_id?: string;
  vessel_id?: string;
  status: string;
  origin_location_id?: string;
  destination_location_id?: string;
  actual_departure?: string;
  eta?: string;
  progress_pct?: number;
  current_lat?: number;
  current_lon?: number;
  route_id?: string;
  cargo_tonnes?: number;
  ccu_count?: number;
}

export interface RoutePolyline {
  route_id: string;
  origin_id?: string;
  destination_id?: string;
  waypoints: [number, number][];
}

export interface WorkOrder {
  work_order_id: string;
  voyage_id?: string;
  location_id?: string;
  type?: string;
  status: string;
  shift?: string;
  planned_start?: string;
  planned_end?: string;
  planned_tonnes?: number;
  actual_tonnes?: number;
  gang_id?: string;
  notes?: string;
}

export interface Resource {
  resource_id: string;
  name: string;
  type?: string;
  location_id?: string;
  status?: string;
  capacity?: number;
  capacity_unit?: string;
}

export interface ResourceAllocation {
  allocation_id: string;
  work_order_id?: string;
  resource_id?: string;
  start_time?: string;
  end_time?: string;
  role?: string;
}

export interface ShiftRoster {
  roster_id: string;
  shift_date?: string;
  shift?: string;
  location_id?: string;
  supervisor_user_id?: string;
  team_size?: number;
}

export interface Timesheet {
  timesheet_id: string;
  work_order_id?: string;
  user_id?: string;
  date?: string;
  hours_worked?: number;
  notes?: string;
}

export interface Inspection {
  inspection_id: string;
  ccu_id?: string;
  inspection_date?: string;
  inspector_user_id?: string;
  result?: string;
  certificate_expiry?: string;
  notes?: string;
}

export interface Document {
  document_id: string;
  document_type?: string;
  linked_entity_type?: string;
  linked_entity_id?: string;
  uploaded_by?: string;
  upload_date?: string;
  ai_extraction_status?: string;
  ai_confidence_pct?: number;
  validation_status?: string;
  expiry_date?: string;
  extracted_fields?: Record<string, unknown>;
  notes?: string;
}

export interface MarineEvent {
  event_id: string;
  voyage_id?: string;
  event_type?: string;
  event_time?: string;
  location_id?: string;
  notes?: string;
}

export interface BillingRequest {
  billing_request_id: string;
  voyage_id?: string;
  customer_id?: string;
  status: string;
  total_aed?: number;
  handling_charge?: number;
  transport_charge?: number;
  marine_service_charge?: number;
  created_date?: string;
  submitted_date?: string;
  approved_date?: string;
  duplicate_check?: string;
  sap_document_number?: string;
  invoice_id?: string;
}

export interface BillingLine {
  billing_line_id: string;
  billing_request_id?: string;
  service_id?: string;
  rate_card_id?: string;
  quantity?: number;
  unit_price?: number;
  amount?: number;
  description?: string;
}

export interface Invoice {
  invoice_id: string;
  billing_request_id?: string;
  customer_id?: string;
  total_aed?: number;
  issue_date?: string;
  due_date?: string;
  sap_status?: string;
  sap_document_number?: string;
}

export interface AIAlert {
  alert_id: string;
  alert_type?: string;
  severity?: string;
  status: string;
  entity_type?: string;
  entity_id?: string;
  message?: string;
  created_at?: string;
  acknowledged_by?: string;
  acknowledged_at?: string;
  resolved_at?: string;
}

export interface PersonaTask {
  task_id: string;
  task_type?: string;
  title?: string;
  description?: string;
  assigned_persona_id?: string;
  assigned_user_id?: string;
  related_entity_type?: string;
  related_entity_id?: string;
  status: string;
  due_time?: string;
  created_at?: string;
}

export interface Notification {
  notification_id: string;
  recipient_persona_id?: string;
  recipient_user_id?: string;
  title?: string;
  body?: string;
  read: boolean;
  created_at?: string;
  entity_type?: string;
  entity_id?: string;
}

export interface AuditEvent {
  event_id: string;
  entity_type?: string;
  entity_id?: string;
  event_type?: string;
  event_time: string;
  actor_user_id?: string;
  actor_persona_id?: string;
  description?: string;
  from_status?: string;
  to_status?: string;
}

export interface SAPIntegrationLog {
  log_id: string;
  billing_request_id?: string;
  sap_document_number?: string;
  status?: string;
  posted_at?: string;
  amount_aed?: number;
  customer_id?: string;
  message?: string;
}

export interface ServiceCatalog {
  service_id: string;
  name?: string;
  category?: string;
  unit?: string;
  description?: string;
}

export interface RateCard {
  rate_card_id: string;
  service_id?: string;
  customer_id?: string;
  unit_price?: number;
  currency?: string;
  valid_from?: string;
  valid_to?: string;
}

export interface Route {
  route_id: string;
  origin_location_id?: string;
  destination_location_id?: string;
  baseline_sailing_hours?: number;
  distance_nm?: number;
}

export interface DashboardKPIs {
  snapshot: string;
  open_demands: number;
  pending_approvals: number;
  cargo_ready_tonnes: number;
  active_voyages: number;
  scheduled_next_24h: number;
  demo_vessels: number;
  jetty_wos_today: number;
  compliance_exceptions: number;
  open_ai_alerts: number;
  tasks_due_2h: number;
  pending_billing_aed: number;
}

export interface KPICardConfig {
  id: string;
  label: string;
  kpi_field: keyof DashboardKPIs | string;
  trend_field?: string;
  unit?: string;
  format?: string;
  icon?: string;
  drill_route?: string;
  theme?: string;
}

export interface NavItem {
  module: string;
  route: string;
  icon: string;
  visible_to: string[];
}

export interface WorkflowTransition {
  entity_type: string;
  from_status: string;
  to_status: string;
  action_label: string;
  trigger_persona_id: string | string[];
  screen: string;
  guard: string | null;
  side_effects: string[];
}

export interface LoginDirectoryEntry {
  persona_id: string;
  demo_email?: string;
  demo_password?: string;
  demo_pin?: string;
}

export interface UITokens {
  brand: Record<string, string>;
  status_colors: Record<string, string>;
  severity_colors: Record<string, string>;
  module_icons: Record<string, string>;
}

export interface MapConfig {
  initial_center: [number, number];
  initial_zoom: number;
  bounds: [[number, number], [number, number]];
  tile_url: string;
  vessel_class_icons?: Record<string, string>;
}

export interface DailyMetric {
  date: string;
  [key: string]: unknown;
}

export interface PublicContextFact {
  fact_id?: string;
  category?: string;
  label: string;
  value: string | number;
  unit?: string;
  source?: string;
  source_url?: string;
  note?: string;
}

export interface NetworkFacility {
  facility_id?: string;
  name: string;
  type?: string;
  location?: string;
  capacity?: string | number;
  capacity_unit?: string;
  public_fact?: string;
  source_url?: string;
}

export interface ToastTemplate {
  key: string;
  title: string;
  body: string;
  variant?: 'success' | 'error' | 'warning' | 'info';
}

export interface EmptyState {
  screen: string;
  heading: string;
  body: string;
  action?: string;
}

export interface SeedData {
  metadata: Metadata;
  dashboard_kpis: DashboardKPIs;
  locations: Location[];
  routes: Route[];
  customers: Customer[];
  suppliers: Supplier[];
  users: User[];
  materials: Material[];
  ccus: CCU[];
  demands: Demand[];
  demand_lines: DemandLine[];
  vessel_classes: VesselClass[];
  vessels: Vessel[];
  manifests: Manifest[];
  manifest_lines: ManifestLine[];
  voyages: Voyage[];
  route_polylines: RoutePolyline[];
  work_orders: WorkOrder[];
  inspections: Inspection[];
  marine_events: MarineEvent[];
  billing_requests: BillingRequest[];
  billing_lines: BillingLine[];
  invoices: Invoice[];
  ai_alerts: AIAlert[];
  daily_metrics: DailyMetric[];
  public_context_facts: PublicContextFact[];
  network_facilities: NetworkFacility[];
  service_catalog: ServiceCatalog[];
  rate_cards: RateCard[];
  personas: Persona[];
  persona_permissions: PersonaPermission[];
  persona_tasks: PersonaTask[];
  notifications: Notification[];
  resources: Resource[];
  resource_allocations: ResourceAllocation[];
  shift_rosters: ShiftRoster[];
  timesheets: Timesheet[];
  documents: Document[];
  audit_events: AuditEvent[];
  screen_data_map: Record<string, unknown>;
  demo_story_steps: Array<{ step: number; persona: string; screen: string; entity: string; action: string }>;
  login_directory: LoginDirectoryEntry[];
  ui_tokens: UITokens;
  map_config: MapConfig;
  workflow_transitions: WorkflowTransition[];
  nav_config: NavItem[];
  kpi_cards_config: KPICardConfig[];
  toast_templates: ToastTemplate[] | Record<string, ToastTemplate>;
  empty_states: EmptyState[] | Record<string, EmptyState>;
  sap_integration_log: SAPIntegrationLog[];
  vessel_classes: VesselClass[];
  sap_integration_log_note?: string;
}
