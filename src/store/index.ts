// ─── ADNOC LogistiQ — Zustand Store ────────────────────────────────────────
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type {
  SeedData, Demand, CCU, Manifest, Voyage, WorkOrder, BillingRequest,
  AIAlert, PersonaTask, Notification, AuditEvent, SAPIntegrationLog,
  WorkflowTransition, DashboardKPIs,
} from '../data/types';
import { getSimulatedNow, interpolateToast, keyById, loadSeedData } from '../data/seedLoader';

// ── Toast system ────────────────────────────────────────────────────────────
export interface Toast {
  id: string;
  title: string;
  body: string;
  variant: 'success' | 'error' | 'warning' | 'info';
}

// ── Store shape ─────────────────────────────────────────────────────────────
export interface LogistiQStore {
  // Load state
  loaded: boolean;
  seedData: SeedData | null;

  // Session
  currentPersonaId: string | null;

  // Mutable entity collections (these are the live-mutated copies)
  demands: Record<string, Demand>;
  ccus: Record<string, CCU>;
  manifests: Record<string, Manifest>;
  voyages: Record<string, Voyage>;
  workOrders: Record<string, WorkOrder>;
  billingRequests: Record<string, BillingRequest>;
  aiAlerts: Record<string, AIAlert>;
  personaTasks: Record<string, PersonaTask>;
  notifications: Record<string, Notification>;
  auditEvents: AuditEvent[];
  sapLog: SAPIntegrationLog[];
  kpis: DashboardKPIs | null;

  // Toast queue
  toasts: Toast[];

  // Actions
  initStore: () => Promise<void>;
  resetDemo: () => Promise<void>;
  setPersona: (personaId: string) => void;
  applyTransition: (entityType: string, entityId: string, actionLabel: string, extra?: Record<string, unknown>) => boolean;
  recordInspection: (
    ccuId: string,
    result: 'Pass' | 'Pass with Observation' | 'Action Required',
    newExpiryDate?: string,
    notes?: string
  ) => void;
  markNotificationRead: (notificationId: string) => void;
  markAllNotificationsRead: () => void;
  dismissToast: (toastId: string) => void;
  pushToast: (toast: Omit<Toast, 'id'>) => void;
  updateVoyageProgress: (voyageId: string) => void;
  updateWorkOrderProgress: (workOrderId: string, actualTonnes: number) => void;
  simulateSAPPost: (billingRequestId: string) => void;
  simulateOCR: (documentId: string) => void;
  createDemand: (
    demandInput: {
      customer_id: string;
      destination_location_id: string;
      priority: string;
      required_date: string;
      notes?: string;
    },
    lineItems: Array<{
      material_id: string;
      quantity: number;
      estimated_weight_kg?: number;
      ccu_id?: string;
    }>
  ) => string;
  createManifest: (manifestInput: {
    origin_location_id: string;
    destination_location_id: string;
    planned_departure?: string;
  }) => string;
}

// ── Default Workflow Transitions ──────────────────────────────────────────────
export const DEFAULT_WORKFLOW_TRANSITIONS: WorkflowTransition[] = [
  // Demand workflow
  { entity_type: 'Demand', from_status: 'Draft', action_label: 'Submit for Approval', to_status: 'Pending Approval', side_effects: ['persona_task PER-APR Approval', 'notification PER-APR'], toast_template: 'Demand {entity_id} submitted for approval' },
  { entity_type: 'Demand', from_status: 'Pending Approval', action_label: 'Approve', to_status: 'Approved', side_effects: ['close originating persona_task', 'notification PER-PLN'], toast_template: 'Demand {entity_id} approved' },
  { entity_type: 'Demand', from_status: 'Pending Approval', action_label: 'Reject / Send Back', to_status: 'Rejected', side_effects: ['close originating persona_task', 'notification PER-PLN'], toast_template: 'Demand {entity_id} rejected and sent back' },
  { entity_type: 'Demand', from_status: 'Pending Approval', action_label: 'Reject', to_status: 'Rejected', side_effects: ['close originating persona_task', 'notification PER-PLN'], toast_template: 'Demand {entity_id} rejected' },
  { entity_type: 'Demand', from_status: 'Approved', action_label: 'Mark Cargo Ready', to_status: 'Cargo Ready', side_effects: [], toast_template: 'Demand {entity_id} marked Cargo Ready' },
  { entity_type: 'Demand', from_status: 'Cargo Ready', action_label: 'Assign Manifest', to_status: 'In Execution', side_effects: [], toast_template: 'Demand {entity_id} assigned to manifest' },
  { entity_type: 'Demand', from_status: 'Rejected', action_label: 'Re-submit', to_status: 'Pending Approval', side_effects: ['persona_task PER-APR Approval'], toast_template: 'Demand {entity_id} resubmitted for approval' },
  { entity_type: 'Demand', from_status: 'Rejected', action_label: 'Submit for Approval', to_status: 'Pending Approval', side_effects: ['persona_task PER-APR Approval'], toast_template: 'Demand {entity_id} resubmitted for approval' },

  // CCU workflow
  { entity_type: 'CCU', from_status: 'Available', action_label: 'Assign to Manifest', to_status: 'Assigned', side_effects: [], toast_template: 'CCU {entity_id} assigned to manifest' },
  { entity_type: 'CCU', from_status: 'Assigned', action_label: 'Confirm Packed', to_status: 'Packed', side_effects: [], toast_template: 'CCU {entity_id} confirmed packed' },
  { entity_type: 'CCU', from_status: 'Packed', action_label: 'Send for Inspection', to_status: 'Inspection Due', side_effects: [], toast_template: 'CCU {entity_id} sent for inspection' },
  { entity_type: 'CCU', from_status: 'Compliance Hold', action_label: 'Send for Inspection', to_status: 'Inspection Due', side_effects: [], toast_template: 'CCU {entity_id} sent for inspection' },
  { entity_type: 'CCU', from_status: 'Compliance Hold', action_label: 'Pass Inspection', to_status: 'Available', side_effects: ['close ai_alert', 'close originating persona_task'], toast_template: 'CCU {entity_id} compliance hold lifted' },
  { entity_type: 'CCU', from_status: 'Compliance Hold', action_label: 'Clear Hold', to_status: 'Available', side_effects: ['close ai_alert', 'close originating persona_task'], toast_template: 'CCU {entity_id} compliance hold lifted' },
  { entity_type: 'CCU', from_status: 'Inspection Due', action_label: 'Pass Inspection', to_status: 'Available', side_effects: ['close ai_alert', 'close originating persona_task'], toast_template: 'CCU {entity_id} inspection passed' },

  // Manifest workflow
  { entity_type: 'Manifest', from_status: 'Draft', action_label: 'Release for Sailing', to_status: 'Released', guard: 'Check CCUs for compliance holds', side_effects: ['create_voyage'], toast_template: 'Manifest {entity_id} released for sailing' },
  { entity_type: 'Manifest', from_status: 'Pending Approval', action_label: 'Approve Manifest', to_status: 'Released', side_effects: ['create_voyage', 'close originating persona_task'], toast_template: 'Manifest {entity_id} approved' },
  { entity_type: 'Manifest', from_status: 'Pending Approval', action_label: 'Reject Manifest', to_status: 'Rejected', side_effects: ['close originating persona_task'], toast_template: 'Manifest {entity_id} rejected' },

  // Voyage workflow
  { entity_type: 'Voyage', from_status: 'Scheduled', action_label: 'Depart Base', to_status: 'Departed', side_effects: [], toast_template: 'Voyage {entity_id} departed base' },
  { entity_type: 'Voyage', from_status: 'Departed', action_label: 'Approach Berth', to_status: 'Approaching', side_effects: [], toast_template: 'Voyage {entity_id} approaching berth' },
  { entity_type: 'Voyage', from_status: 'Approaching', action_label: 'Berth Vessel', to_status: 'At Berth', side_effects: [], toast_template: 'Voyage {entity_id} birthed' },

  // WorkOrder workflow
  { entity_type: 'WorkOrder', from_status: 'Scheduled', action_label: 'Start Work Order', to_status: 'In Progress', side_effects: [], toast_template: 'Work order {entity_id} in progress' },
  { entity_type: 'WorkOrder', from_status: 'Scheduled', action_label: 'Start Work', to_status: 'In Progress', side_effects: [], toast_template: 'Work order {entity_id} in progress' },
  { entity_type: 'WorkOrder', from_status: 'In Progress', action_label: 'Complete Work Order', to_status: 'Completed', side_effects: [], toast_template: 'Work order {entity_id} completed' },

  // BillingRequest workflow
  { entity_type: 'BillingRequest', from_status: 'Draft', action_label: 'Submit for Approval', to_status: 'Ready for Approval', side_effects: ['persona_task PER-FIN Approval'], toast_template: 'Billing request {entity_id} submitted' },
  { entity_type: 'BillingRequest', from_status: 'Ready for Approval', action_label: 'Validate & Submit', to_status: 'Ready for Approval', side_effects: ['persona_task PER-FIN Approval'], toast_template: 'Billing request {entity_id} validated' },
  { entity_type: 'BillingRequest', from_status: 'Ready for Approval', action_label: 'Approve Billing', to_status: 'Approved', side_effects: ['close originating persona_task'], toast_template: 'Billing request {entity_id} approved' },
  { entity_type: 'BillingRequest', from_status: 'Ready for Approval', action_label: 'Approve', to_status: 'Approved', side_effects: ['close originating persona_task'], toast_template: 'Billing request {entity_id} approved' },
  { entity_type: 'BillingRequest', from_status: 'Ready for Approval', action_label: 'Reject Billing', to_status: 'Rejected', side_effects: ['close originating persona_task'], toast_template: 'Billing request {entity_id} rejected' },
  { entity_type: 'BillingRequest', from_status: 'Ready for Approval', action_label: 'Reject', to_status: 'Rejected', side_effects: ['close originating persona_task'], toast_template: 'Billing request {entity_id} rejected' },
  { entity_type: 'BillingRequest', from_status: 'Approved', action_label: 'Post to SAP S/4HANA', to_status: 'Posted to SAP', side_effects: [], toast_template: 'Billing request {entity_id} posted to SAP' },

  // AIAlert workflow
  { entity_type: 'AIAlert', from_status: 'Open', action_label: 'Acknowledge', to_status: 'Acknowledged', side_effects: [], toast_template: 'Alert {entity_id} acknowledged' },
  { entity_type: 'AIAlert', from_status: 'Open', action_label: 'Resolve', to_status: 'Resolved', side_effects: [], toast_template: 'Alert {entity_id} resolved' },
  { entity_type: 'AIAlert', from_status: 'Acknowledged', action_label: 'Resolve', to_status: 'Resolved', side_effects: [], toast_template: 'Alert {entity_id} resolved' },

  // PersonaTask workflow
  { entity_type: 'PersonaTask', from_status: 'Open', action_label: 'Complete Task', to_status: 'Completed', side_effects: [], toast_template: 'Task {entity_id} completed' },
];

// ── Store implementation ────────────────────────────────────────────────────
export const useStore = create<LogistiQStore>()(
  persist(
    (set, get) => ({
      loaded: false,
      seedData: null,
      currentPersonaId: null,
      demands: {},
      ccus: {},
      manifests: {},
      voyages: {},
      workOrders: {},
      billingRequests: {},
      aiAlerts: {},
      personaTasks: {},
      notifications: {},
      auditEvents: [],
      sapLog: [],
      kpis: null,
      toasts: [],

      // ── Init (loads seed → hydrates store) ──────────────────────────────
      initStore: async () => {
        const existing = get();
        if (existing.loaded && existing.seedData) return; // already hydrated

        const seed = await loadSeedData();
        const cleanSeed = {
          ...seed,
          demands: [],
          demand_lines: [],
          manifests: [],
          voyages: [],
          work_orders: [],
          billing_requests: [],
          ai_alerts: [],
          persona_tasks: [],
          notifications: [],
          audit_events: [],
          sap_integration_log: [],
          personas: seed.personas.map((p: any) => {
            const updated = { ...p, name: p.persona_name || p.name };
            if (p.persona_id === 'PER-OPS') updated.avatar_initials = 'CC';
            if (p.persona_id === 'PER-PLN') updated.avatar_initials = 'DP';
            if (p.persona_id === 'PER-APR') updated.avatar_initials = 'AP';
            if (p.persona_id === 'PER-HSE') updated.avatar_initials = 'IQ';
            if (p.persona_id === 'PER-VSL') updated.avatar_initials = 'VP';
            if (p.persona_id === 'PER-JTY') updated.avatar_initials = 'JO';
            if (p.persona_id === 'PER-MAR') updated.avatar_initials = 'MO';
            if (p.persona_id === 'PER-BIL') updated.avatar_initials = 'BW';
            if (p.persona_id === 'PER-FIN') updated.avatar_initials = 'CA';
            if (p.persona_id === 'PER-IT') updated.avatar_initials = 'AD';
            return updated;
          }),
          vessels: (seed.vessels || []).map((v: any) => ({
            ...v,
            name: v.display_name || v.name || '',
            status: v.operational_status || v.status || 'Available',
            vessel_class_id: v.vessel_class || v.vessel_class_id || 'PSV',
            max_cargo_tonnes: v.dwt_t || v.max_cargo_tonnes || 3000,
          })),
          materials: (seed.materials || []).map((m: any) => ({
            ...m,
            name: m.description || m.name || m.material_id || '',
            weight_per_unit_kg: m.unit_weight_kg || m.weight_per_unit_kg || 100,
          })),
        };

        set({
          loaded: true,
          seedData: cleanSeed,
          demands: {},
          ccus: keyById<CCU>(seed.ccus, 'ccu_id'),
          manifests: {},
          voyages: {},
          workOrders: {},
          billingRequests: {},
          aiAlerts: {},
          personaTasks: {},
          notifications: {},
          auditEvents: [],
          sapLog: [],
          kpis: {
            ...seed.dashboard_kpis,
            open_demands: 0,
            pending_approvals: 0,
            active_voyages: 0,
            scheduled_next_24h: 0,
            jetty_wos_today: 0,
            compliance_exceptions: 0,
            open_ai_alerts: 0,
            pending_billing_aed: 0,
          },
        });
      },

      // ── Reset demo ────────────────────────────────────────────────────────
      resetDemo: async () => {
        const seed = await loadSeedData();
        const cleanSeed = {
          ...seed,
          demands: [],
          demand_lines: [],
          manifests: [],
          voyages: [],
          work_orders: [],
          billing_requests: [],
          ai_alerts: [],
          persona_tasks: [],
          notifications: [],
          audit_events: [],
          sap_integration_log: [],
          personas: seed.personas.map((p: any) => {
            const updated = { ...p, name: p.persona_name || p.name };
            if (p.persona_id === 'PER-OPS') updated.avatar_initials = 'CC';
            if (p.persona_id === 'PER-PLN') updated.avatar_initials = 'DP';
            if (p.persona_id === 'PER-APR') updated.avatar_initials = 'AP';
            if (p.persona_id === 'PER-HSE') updated.avatar_initials = 'IQ';
            if (p.persona_id === 'PER-VSL') updated.avatar_initials = 'VP';
            if (p.persona_id === 'PER-JTY') updated.avatar_initials = 'JO';
            if (p.persona_id === 'PER-MAR') updated.avatar_initials = 'MO';
            if (p.persona_id === 'PER-BIL') updated.avatar_initials = 'BW';
            if (p.persona_id === 'PER-FIN') updated.avatar_initials = 'CA';
            if (p.persona_id === 'PER-IT') updated.avatar_initials = 'AD';
            return updated;
          }),
          vessels: (seed.vessels || []).map((v: any) => ({
            ...v,
            name: v.display_name || v.name || '',
            status: v.operational_status || v.status || 'Available',
            vessel_class_id: v.vessel_class || v.vessel_class_id || 'PSV',
            max_cargo_tonnes: v.dwt_t || v.max_cargo_tonnes || 3000,
          })),
          materials: (seed.materials || []).map((m: any) => ({
            ...m,
            name: m.description || m.name || m.material_id || '',
            weight_per_unit_kg: m.unit_weight_kg || m.weight_per_unit_kg || 100,
          })),
        };

        set({
          loaded: true,
          seedData: cleanSeed,
          currentPersonaId: null,
          demands: {},
          ccus: keyById<CCU>(seed.ccus, 'ccu_id'),
          manifests: {},
          voyages: {},
          workOrders: {},
          billingRequests: {},
          aiAlerts: {},
          personaTasks: {},
          notifications: {},
          auditEvents: [],
          sapLog: [],
          kpis: {
            ...seed.dashboard_kpis,
            open_demands: 0,
            pending_approvals: 0,
            active_voyages: 0,
            scheduled_next_24h: 0,
            jetty_wos_today: 0,
            compliance_exceptions: 0,
            open_ai_alerts: 0,
            pending_billing_aed: 0,
          },
          toasts: [],
        });
      },

      // ── Set persona ───────────────────────────────────────────────────────
      setPersona: (personaId: string) => {
        set({ currentPersonaId: personaId });
      },

      // ── Core transition engine ────────────────────────────────────────────
      applyTransition: (entityType: string, entityId: string, actionLabel: string, extra?: Record<string, unknown>) => {
        const state = get();
        const { seedData } = state;
        if (!seedData) return false;

        // Find current status
        let currentStatus = '';
        switch (entityType) {
          case 'Demand': currentStatus = state.demands[entityId]?.status || ''; break;
          case 'CCU': currentStatus = state.ccus[entityId]?.status || ''; break;
          case 'Manifest': currentStatus = state.manifests[entityId]?.status || ''; break;
          case 'Voyage': currentStatus = state.voyages[entityId]?.status || ''; break;
          case 'WorkOrder': currentStatus = state.workOrders[entityId]?.status || ''; break;
          case 'BillingRequest': currentStatus = state.billingRequests[entityId]?.status || ''; break;
          case 'AIAlert': currentStatus = state.aiAlerts[entityId]?.status || ''; break;
          case 'PersonaTask': currentStatus = state.personaTasks[entityId]?.status || ''; break;
        }

        // Combine seed transitions with defaults so custom/fallback rules are always available
        const seedTransitions = (seedData && Array.isArray(seedData.workflow_transitions)) ? seedData.workflow_transitions : [];
        const transitionsList = [...seedTransitions, ...DEFAULT_WORKFLOW_TRANSITIONS];

        const targetLabel = actionLabel.trim().toLowerCase();
        const transition: WorkflowTransition | undefined = transitionsList.find((t) => {
          if (t.entity_type !== entityType || t.from_status !== currentStatus) return false;
          const tLabel = t.action_label.trim().toLowerCase();
          if (tLabel === targetLabel) return true;
          if (targetLabel.includes('assign') && tLabel.includes('assign')) return true;
          if (targetLabel.includes('reject') && tLabel.includes('reject')) return true;
          if (targetLabel.includes('approve') && tLabel.includes('approve')) return true;
          if (targetLabel.includes('submit') && tLabel.includes('submit')) return true;
          if (targetLabel.includes('pack') && tLabel.includes('pack')) return true;
          if (targetLabel.includes('inspect') && tLabel.includes('inspect')) return true;
          return false;
        });

        if (!transition) {
          console.warn(`No transition found: ${entityType}/${currentStatus}/${actionLabel}`);
          return false;
        }

        // Guard check
        if (transition.guard) {
          const guardResult = checkGuard(transition.guard, entityId, entityType, state);
          if (!guardResult.pass) {
            get().pushToast({ title: 'Action Blocked', body: guardResult.reason, variant: 'warning' });
            return false;
          }
        }

        const newStatus = transition.to_status;
        const now = getSimulatedNow();

        // Apply status update
        set((s) => {
          const updates: Partial<LogistiQStore> = {};

          switch (entityType) {
            case 'Demand':
              updates.demands = { ...s.demands, [entityId]: { ...s.demands[entityId], status: newStatus } };
              break;
            case 'CCU':
              updates.ccus = { ...s.ccus, [entityId]: { ...s.ccus[entityId], status: newStatus } };
              break;
            case 'Manifest':
              updates.manifests = { ...s.manifests, [entityId]: { ...s.manifests[entityId], status: newStatus } };
              break;
            case 'Voyage':
              updates.voyages = { ...s.voyages, [entityId]: { ...s.voyages[entityId], status: newStatus } };
              break;
            case 'WorkOrder':
              updates.workOrders = { ...s.workOrders, [entityId]: { ...s.workOrders[entityId], status: newStatus, ...(extra || {}) } };
              break;
            case 'BillingRequest':
              updates.billingRequests = { ...s.billingRequests, [entityId]: { ...s.billingRequests[entityId], status: newStatus } };
              break;
            case 'AIAlert':
              updates.aiAlerts = { ...s.aiAlerts, [entityId]: { ...s.aiAlerts[entityId], status: newStatus } };
              break;
            case 'PersonaTask':
              updates.personaTasks = { ...s.personaTasks, [entityId]: { ...s.personaTasks[entityId], status: newStatus } };
              break;
          }

          // Append audit event
          const auditEvent: AuditEvent = {
            event_id: `AUD-${Date.now()}`,
            entity_type: entityType,
            entity_id: entityId,
            event_type: actionLabel,
            event_time: now,
            actor_persona_id: s.currentPersonaId || undefined,
            description: `${actionLabel}: ${entityId} moved from ${currentStatus} to ${newStatus}`,
            from_status: currentStatus,
            to_status: newStatus,
          };
          updates.auditEvents = [auditEvent, ...s.auditEvents];

          // Execute side effects
          const newPersonaTasks = { ...s.personaTasks };
          const newNotifications = { ...s.notifications };
          const newAIAlerts = { ...s.aiAlerts };

          for (const effect of transition.side_effects) {
            // Create persona task
            if (effect.includes('persona_task') || effect.includes('Approval')) {
              const taskPersonaMatch = effect.match(/PER-[A-Z]+/);
              if (taskPersonaMatch) {
                const taskId = `TASK-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
                const taskType = effect.includes('Approval') ? 'Approval' : 'Action';
                newPersonaTasks[taskId] = {
                  task_id: taskId,
                  task_type: taskType,
                  title: `${actionLabel} — ${entityId}`,
                  description: effect,
                  assigned_persona_id: taskPersonaMatch[0],
                  related_entity_type: entityType,
                  related_entity_id: entityId,
                  status: 'Open',
                  due_time: now,
                  created_at: now,
                };
              }
            }

            // Create notification
            if (effect.includes('notification')) {
              const notifPersonaMatch = effect.match(/PER-[A-Z]+/);
              const notifId = `NOTIF-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
              newNotifications[notifId] = {
                notification_id: notifId,
                recipient_persona_id: notifPersonaMatch ? notifPersonaMatch[0] : s.currentPersonaId || undefined,
                title: `${actionLabel} — ${entityId}`,
                body: `Status changed to ${newStatus}`,
                read: false,
                created_at: now,
                entity_type: entityType,
                entity_id: entityId,
              };
            }

            // Close linked persona tasks on approval, rejection, or completion
            if (
              effect.includes('close originating persona_task') ||
              ['Approved', 'Rejected', 'Completed', 'Closed'].includes(newStatus)
            ) {
              for (const [taskId, task] of Object.entries(newPersonaTasks)) {
                if (task.related_entity_id === entityId && task.status === 'Open') {
                  newPersonaTasks[taskId] = { ...task, status: 'Closed' };
                }
              }
            }

            // Resolve linked AI alerts
            if (effect.includes('close ai_alert') || effect.includes('close_ai_alert')) {
              for (const [alertId, alert] of Object.entries(newAIAlerts)) {
                if (alert.entity_id === entityId && alert.status === 'Open') {
                  newAIAlerts[alertId] = { ...alert, status: 'Resolved', resolved_at: now };
                }
              }
            }

            // Create voyage and work order when manifest is released
            if (
              effect.includes('create Voyage') ||
              effect.includes('create_voyage') ||
              effect.includes('create/attach Voyage')
            ) {
              const manifest = s.manifests[entityId];
              if (manifest) {
                const voyageId = `VYG-${Date.now()}`;
                const newVoyage: Voyage = {
                  voyage_id: voyageId,
                  manifest_id: entityId,
                  vessel_id: manifest.vessel_id,
                  status: 'Scheduled',
                  origin_location_id: manifest.origin_location_id,
                  destination_location_id: manifest.destination_location_id,
                  progress_pct: 0,
                  cargo_tonnes: manifest.total_cargo_tonnes,
                };
                if (!updates.voyages) updates.voyages = { ...s.voyages };
                updates.voyages[voyageId] = newVoyage;

                // Dynamically spawn the Work Order for offshore jetty unloading
                const workOrderId = `WO-${Date.now()}`;
                const newWorkOrder: WorkOrder = {
                  work_order_id: workOrderId,
                  voyage_id: voyageId,
                  type: 'Offload Cargo',
                  status: 'Scheduled',
                  vessel_id: manifest.vessel_id,
                  location_id: manifest.destination_location_id,
                  planned_tonnes: manifest.total_cargo_tonnes || 10,
                  actual_tonnes: 0,
                  created_at: now,
                };
                if (!updates.workOrders) updates.workOrders = { ...s.workOrders };
                updates.workOrders[workOrderId] = newWorkOrder;
              }
            }
          }

          // Set linked CCUs to In Transit when Manifest is Released
          if (entityType === 'Manifest' && (newStatus === 'Released' || newStatus === 'In Execution')) {
            const manifestLines = s.seedData?.manifest_lines || [];
            const linkedCCUIds = manifestLines
              .filter((ml) => ml.manifest_id === entityId && ml.ccu_id)
              .map((ml) => ml.ccu_id as string);

            if (linkedCCUIds.length > 0) {
              const updatedCCUs = { ...(updates.ccus || s.ccus) };
              for (const ccuId of linkedCCUIds) {
                if (updatedCCUs[ccuId]) {
                  updatedCCUs[ccuId] = { ...updatedCCUs[ccuId], status: 'In Transit' };
                }
              }
              updates.ccus = updatedCCUs;
            }

            const linkedDemandIds = manifestLines
              .filter((ml) => ml.manifest_id === entityId && ml.demand_id)
              .map((ml) => ml.demand_id as string);

            if (linkedDemandIds.length > 0) {
              const updatedDemands = { ...(updates.demands || s.demands) };
              for (const demandId of linkedDemandIds) {
                if (updatedDemands[demandId]) {
                  updatedDemands[demandId] = { ...updatedDemands[demandId], status: 'In Execution' };
                }
              }
              updates.demands = updatedDemands;
            }
          }

          // Create Billing Request when Work Order is Completed
          if (entityType === 'WorkOrder' && newStatus === 'Completed') {
            const wo = s.workOrders[entityId];
            if (wo) {
              const billingId = `BIL-${Date.now()}`;
              const newBilling: BillingRequest = {
                billing_request_id: billingId,
                voyage_id: wo.voyage_id,
                customer_id: 'CUST-001', // default customer
                status: 'Pending Validation',
                total_aed: (wo.actual_tonnes || wo.planned_tonnes || 10) * 1500, // freight rate
                created_at: now,
              };
              if (!updates.billingRequests) updates.billingRequests = { ...s.billingRequests };
              updates.billingRequests[billingId] = newBilling;
            }
          }

          updates.personaTasks = newPersonaTasks;
          updates.notifications = newNotifications;
          updates.aiAlerts = newAIAlerts;

          // Recalculate live KPIs
          const newKpis = recalcKPIs(s, updates);
          updates.kpis = newKpis;

          return updates;
        });

        // Fire toast
        const isRejected = newStatus === 'Rejected';
        const isApproved = newStatus === 'Approved';
        const variant = isRejected ? 'error' : isApproved ? 'success' : 'info';
        const toastBody = transition.toast_template
          ? interpolateToast(transition.toast_template, entityId)
          : `${entityType} ${entityId} status updated to ${newStatus}`;

        get().pushToast({
          title: isRejected ? `${actionLabel} — Rejected` : isApproved ? `${actionLabel} — Approved` : actionLabel,
          body: toastBody,
          variant,
        });

        return true;
      },

      // ── Record Inspection ──────────────────────────────────────────────────
      recordInspection: (
        ccuId: string,
        result: 'Pass' | 'Pass with Observation' | 'Action Required',
        newExpiryDate?: string,
        notes?: string
      ) => {
        const state = get();
        const ccu = state.ccus[ccuId];
        if (!ccu) return;

        const now = getSimulatedNow();
        const todayStr = now.split('T')[0];
        const certExpiry = newExpiryDate || '2027-08-18';
        const isPass = result === 'Pass' || result === 'Pass with Observation';
        const newStatus = isPass ? 'Available' : 'Compliance Hold';

        const updatedCCU: CCU = {
          ...ccu,
          status: newStatus,
          lifting_cert_expiry: isPass ? certExpiry : ccu.lifting_cert_expiry,
          last_inspection_date: todayStr,
        };

        if (state.seedData) {
          if (!state.seedData.inspections) state.seedData.inspections = [];
          state.seedData.inspections.unshift({
            inspection_id: `INSP-${Date.now()}`,
            ccu_id: ccuId,
            inspection_date: todayStr,
            result: isPass ? 'Pass' : 'Action Required',
            inspector_persona_id: state.currentPersonaId || 'PER-HSE',
            lifting_cert_expiry: certExpiry,
            notes: notes || (isPass ? 'Lifting & NDT inspection passed. Certificate renewed.' : 'Defects identified.'),
          });
        }

        const updatedAlerts = { ...state.aiAlerts };
        if (isPass) {
          for (const [alertId, alert] of Object.entries(updatedAlerts)) {
            if (alert.entity_id === ccuId && alert.status === 'Open') {
              updatedAlerts[alertId] = { ...alert, status: 'Resolved', resolved_at: now };
            }
          }
        }

        const auditEvent: AuditEvent = {
          event_id: `AUD-${Date.now()}`,
          entity_type: 'CCU',
          entity_id: ccuId,
          event_type: 'Inspection',
          event_time: now,
          actor_persona_id: state.currentPersonaId || 'PER-HSE',
          description: `Inspection Result (${result}): ${ccuId} status updated to ${newStatus}. Cert expiry: ${certExpiry}`,
          from_status: ccu.status,
          to_status: newStatus,
        };

        set({
          ccus: { ...state.ccus, [ccuId]: updatedCCU },
          aiAlerts: updatedAlerts,
          auditEvents: [auditEvent, ...state.auditEvents],
        });

        get().pushToast({
          title: `Inspection Recorded: ${result}`,
          body: isPass
            ? `CCU ${ccuId} passed inspection. Status updated to Available (Cert Expiry: ${certExpiry}).`
            : `CCU ${ccuId} placed on Compliance Hold.`,
          variant: isPass ? 'success' : 'error',
        });
      },

      // ── Notifications ─────────────────────────────────────────────────────
      markNotificationRead: (notificationId: string) => {
        set((s) => ({
          notifications: {
            ...s.notifications,
            [notificationId]: { ...s.notifications[notificationId], read: true },
          },
        }));
      },

      markAllNotificationsRead: () => {
        set((s) => {
          const updated: Record<string, typeof s.notifications[string]> = {};
          for (const [id, n] of Object.entries(s.notifications)) {
            updated[id] = { ...n, read: true };
          }
          return { notifications: updated };
        });
      },

      // ── Toasts ────────────────────────────────────────────────────────────
      pushToast: (toast: Omit<Toast, 'id'>) => {
        const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
        set((s) => ({ toasts: [...s.toasts, { ...toast, id }] }));
        setTimeout(() => {
          get().dismissToast(id);
        }, 5000);
      },

      dismissToast: (toastId: string) => {
        set((s) => ({ toasts: s.toasts.filter((t) => t.id !== toastId) }));
      },

      // ── Voyage AIS simulation ─────────────────────────────────────────────
      updateVoyageProgress: (voyageId: string) => {
        set((s) => {
          const voyage = s.voyages[voyageId];
          if (!voyage) return {};
          const currentPct = voyage.progress_pct || 0;
          const newPct = Math.min(100, currentPct + 15);
          let newStatus = voyage.status;
          if (newPct >= 100) newStatus = 'Completed';
          else if (newPct >= 85) newStatus = 'Approaching';
          else if (newPct >= 10) newStatus = 'Departed';

          // Interpolate position along route
          const seed = s.seedData;
          let newLat = voyage.current_lat;
          let newLon = voyage.current_lon;
          if (seed && voyage.route_id) {
            const poly = seed.route_polylines.find((r) => r.route_id === voyage.route_id);
            if (poly && poly.waypoints.length >= 2) {
              const pct = newPct / 100;
              const idx = Math.floor(pct * (poly.waypoints.length - 1));
              const wp = poly.waypoints[Math.min(idx, poly.waypoints.length - 1)];
              newLat = wp[0];
              newLon = wp[1];
            }
          }

          return {
            voyages: {
              ...s.voyages,
              [voyageId]: {
                ...voyage,
                progress_pct: newPct,
                status: newStatus,
                current_lat: newLat,
                current_lon: newLon,
              },
            },
            auditEvents: [{
              event_id: `AUD-AIS-${Date.now()}`,
              entity_type: 'Voyage',
              entity_id: voyageId,
              event_type: 'AIS Ping',
              event_time: getSimulatedNow(),
              description: `AIS ping — progress ${newPct}% — status ${newStatus}`,
              from_status: voyage.status,
              to_status: newStatus,
            }, ...s.auditEvents],
          };
        });
        get().pushToast({ title: 'AIS Ping Received', body: `Voyage ${voyageId} updated`, variant: 'info' });
      },

      // ── Work order actual tonnage ──────────────────────────────────────────
      updateWorkOrderProgress: (workOrderId: string, actualTonnes: number) => {
        set((s) => ({
          workOrders: {
            ...s.workOrders,
            [workOrderId]: { ...s.workOrders[workOrderId], actual_tonnes: actualTonnes },
          },
        }));
      },

      // ── SAP posting simulation ────────────────────────────────────────────
      simulateSAPPost: (billingRequestId: string) => {
        const now = getSimulatedNow();
        const sapDocNum = `SAP-${Date.now()}`;
        set((s) => {
          const br = s.billingRequests[billingRequestId];
          const newLogEntry: SAPIntegrationLog = {
            log_id: `SAP-LOG-${Date.now()}`,
            billing_request_id: billingRequestId,
            sap_document_number: sapDocNum,
            status: 'Success',
            posted_at: now,
            amount_aed: br?.total_aed,
            message: 'Successfully posted to SAP S/4HANA',
          };
          return {
            billingRequests: {
              ...s.billingRequests,
              [billingRequestId]: {
                ...s.billingRequests[billingRequestId],
                status: 'Posted to SAP',
                sap_document_number: sapDocNum,
              },
            },
            sapLog: [newLogEntry, ...s.sapLog],
            auditEvents: [{
              event_id: `AUD-SAP-${Date.now()}`,
              entity_type: 'BillingRequest',
              entity_id: billingRequestId,
              event_type: 'SAP Post',
              event_time: now,
              description: `Posted to SAP: ${sapDocNum}`,
              from_status: s.billingRequests[billingRequestId]?.status,
              to_status: 'Posted to SAP',
            }, ...s.auditEvents],
          };
        });
        get().pushToast({ title: 'Posted to SAP', body: `Document ${sapDocNum} created in SAP S/4HANA`, variant: 'success' });
      },

      // ── OCR simulation ────────────────────────────────────────────────────
      simulateOCR: (_documentId: string) => {
        get().pushToast({
          title: 'Document Processed',
          body: 'AI extraction complete — 96.4% confidence',
          variant: 'success',
        });
      },

      // ── Create Demand ──────────────────────────────────────────────────────
      createDemand: (demandInput, lineItems) => {
        const state = get();
        const count = Object.keys(state.demands).length + 1028;
        const demandId = `DEM-2026-${count}`;
        const now = getSimulatedNow();

        const newDemand: Demand = {
          demand_id: demandId,
          customer_id: demandInput.customer_id,
          destination_location_id: demandInput.destination_location_id,
          priority: demandInput.priority,
          required_date: demandInput.required_date,
          requested_date: now.split('T')[0],
          status: 'Draft',
          notes: demandInput.notes || 'Created via Demand Planning workbench',
          created_by_user_id: state.currentPersonaId || 'PER-PLN',
          created_at: now,
        };

        const newLines = lineItems.map((item, idx) => ({
          demand_line_id: `DL-${demandId.replace('DEM-', '')}-${String(idx + 1).padStart(2, '0')}`,
          demand_id: demandId,
          material_id: item.material_id,
          quantity: Number(item.quantity) || 1,
          estimated_weight_kg: Number(item.estimated_weight_kg) || 1000,
          ccu_id: item.ccu_id || undefined,
        }));

        const updatedDemandLines = [
          ...(state.seedData?.demand_lines || []),
          ...newLines,
        ];

        const auditEntry = {
          event_id: `AUD-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
          entity_type: 'Demand',
          entity_id: demandId,
          event_type: 'Created Demand Request',
          event_time: now,
          actor_persona_id: state.currentPersonaId || 'PER-PLN',
          description: `Demand ${demandId} created with ${newLines.length} line items (${demandInput.priority} Priority).`,
          from_status: '',
          to_status: 'Draft',
        };

        const updatedDemands = { ...state.demands, [demandId]: newDemand };

        const newSeedData = state.seedData
          ? { ...state.seedData, demand_lines: updatedDemandLines }
          : null;

        set({
          demands: updatedDemands,
          seedData: newSeedData,
          auditEvents: [auditEntry, ...state.auditEvents],
          kpis: recalcKPIs(state, { demands: updatedDemands }),
        });

        get().pushToast({
          title: 'Demand Request Created',
          body: `${demandId} created as Draft with ${newLines.length} material line(s).`,
          variant: 'success',
        });

        return demandId;
      },
      createManifest: (input) => {
        const state = get();
        const count = Object.keys(state.manifests).length + 101;
        const manifestId = `MAN-2026-${count}`;
        const now = getSimulatedNow();

        const newManifest: Manifest = {
          manifest_id: manifestId,
          status: 'Draft',
          origin_location_id: input.origin_location_id,
          destination_location_id: input.destination_location_id,
          planned_departure: input.planned_departure || now.split('T')[0],
          total_cargo_tonnes: 0,
        };

        set((s) => ({
          manifests: { ...s.manifests, [manifestId]: newManifest },
        }));

        get().pushToast({
          title: 'Manifest Created',
          body: `${manifestId} created as Draft for Voyage loadout planning.`,
          variant: 'success',
        });

        return manifestId;
      },
    }),
    {
      name: 'logistiq-demo-v5-clean',
      // Only persist mutable state, not the raw seed (it's big)
      partialize: (s) => ({
        currentPersonaId: s.currentPersonaId,
        demands: s.demands,
        ccus: s.ccus,
        manifests: s.manifests,
        voyages: s.voyages,
        workOrders: s.workOrders,
        billingRequests: s.billingRequests,
        aiAlerts: s.aiAlerts,
        personaTasks: s.personaTasks,
        notifications: s.notifications,
        auditEvents: s.auditEvents,
        sapLog: s.sapLog,
        kpis: s.kpis,
        loaded: s.loaded,
      }),
    }
  )
);

// ── Guard checker ────────────────────────────────────────────────────────────
function checkGuard(
  guard: string,
  entityId: string,
  _entityType: string,
  state: LogistiQStore
): { pass: boolean; reason: string } {
  // Compliance hold guard — most important for the demo
  if (guard.toLowerCase().includes('compliance hold')) {
    const manifest = state.manifests[entityId];
    if (!manifest) return { pass: true, reason: '' };
    const seed = state.seedData;
    if (!seed) return { pass: true, reason: '' };

    // Find all manifest lines for this manifest
    const manifestLines = seed.manifest_lines.filter((ml) => ml.manifest_id === entityId);
    for (const line of manifestLines) {
      if (line.ccu_id) {
        const ccu = state.ccus[line.ccu_id];
        if (ccu && ccu.status === 'Compliance Hold') {
          return {
            pass: false,
            reason: `${line.ccu_id} is on Compliance Hold — resolve before releasing manifest`,
          };
        }
      }
    }
  }

  return { pass: true, reason: '' };
}

// ── KPI recalculator ──────────────────────────────────────────────────────────
function recalcKPIs(
  state: LogistiQStore,
  updates: Partial<LogistiQStore>
): DashboardKPIs | null {
  if (!state.kpis) return null;

  const demands = (updates.demands || state.demands) as Record<string, { status: string }>;
  const billingRequests = (updates.billingRequests || state.billingRequests) as Record<string, { status: string; total_aed?: number }>;
  const aiAlerts = (updates.aiAlerts || state.aiAlerts) as Record<string, { status: string }>;
  const personaTasks = (updates.personaTasks || state.personaTasks) as Record<string, { status: string; due_time?: string }>;
  const voyages = (updates.voyages || state.voyages) as Record<string, { status: string }>;
  const ccus = (updates.ccus || state.ccus) as Record<string, { status: string }>;

  const openDemands = Object.values(demands).filter(
    (d) => !['Completed', 'Cancelled', 'In Execution'].includes(d.status)
  ).length;

  const pendingApprovals = Object.values(demands).filter(
    (d) => d.status === 'Pending Approval'
  ).length + Object.values(billingRequests).filter(
    (b) => b.status === 'Ready for Approval' || b.status === 'Pending Validation'
  ).length;

  const activeVoyages = Object.values(voyages).filter(
    (v) => ['Departed', 'Approaching', 'At Berth', 'Scheduled'].includes(v.status)
  ).length;

  const openAlerts = Object.values(aiAlerts).filter((a) => a.status === 'Open').length;

  const complianceExceptions = Object.values(ccus).filter(
    (c) => c.status === 'Compliance Hold'
  ).length;

  const pendingBilling = Object.values(billingRequests)
    .filter((b) => !['Posted to SAP', 'Invoiced'].includes(b.status))
    .reduce((sum, b) => sum + (b.total_aed || 0), 0);

  const now = getSimulatedNow();
  const tasksDue2h = Object.values(personaTasks).filter((t) => {
    if (t.status !== 'Open' || !t.due_time) return false;
    const diff = new Date(t.due_time).getTime() - new Date(now).getTime();
    return diff > 0 && diff < 2 * 60 * 60 * 1000;
  }).length;

  return {
    ...state.kpis,
    open_demands: openDemands,
    pending_approvals: pendingApprovals,
    active_voyages: activeVoyages,
    open_ai_alerts: openAlerts,
    compliance_exceptions: complianceExceptions,
    pending_billing_aed: pendingBilling,
    tasks_due_2h: tasksDue2h,
  };
}
