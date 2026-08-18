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
}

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
        set({
          loaded: true,
          seedData: seed,
          demands: keyById<Demand>(seed.demands, 'demand_id'),
          ccus: keyById<CCU>(seed.ccus, 'ccu_id'),
          manifests: keyById<Manifest>(seed.manifests, 'manifest_id'),
          voyages: keyById<Voyage>(seed.voyages, 'voyage_id'),
          workOrders: keyById<WorkOrder>(seed.work_orders, 'work_order_id'),
          billingRequests: keyById<BillingRequest>(seed.billing_requests, 'billing_request_id'),
          aiAlerts: keyById<AIAlert>(seed.ai_alerts, 'alert_id'),
          personaTasks: keyById<PersonaTask>(seed.persona_tasks, 'task_id'),
          notifications: keyById<Notification>(seed.notifications, 'notification_id'),
          auditEvents: [...seed.audit_events],
          sapLog: Array.isArray(seed.sap_integration_log) ? [...seed.sap_integration_log] : [],
          kpis: { ...seed.dashboard_kpis },
        });
      },

      // ── Reset demo ────────────────────────────────────────────────────────
      resetDemo: async () => {
        // Wipe localStorage persisted data, then reload
        const seed = await loadSeedData();
        set({
          loaded: true,
          seedData: seed,
          currentPersonaId: null,
          demands: keyById<Demand>(seed.demands, 'demand_id'),
          ccus: keyById<CCU>(seed.ccus, 'ccu_id'),
          manifests: keyById<Manifest>(seed.manifests, 'manifest_id'),
          voyages: keyById<Voyage>(seed.voyages, 'voyage_id'),
          workOrders: keyById<WorkOrder>(seed.work_orders, 'work_order_id'),
          billingRequests: keyById<BillingRequest>(seed.billing_requests, 'billing_request_id'),
          aiAlerts: keyById<AIAlert>(seed.ai_alerts, 'alert_id'),
          personaTasks: keyById<PersonaTask>(seed.persona_tasks, 'task_id'),
          notifications: keyById<Notification>(seed.notifications, 'notification_id'),
          auditEvents: [...seed.audit_events],
          sapLog: Array.isArray(seed.sap_integration_log) ? [...seed.sap_integration_log] : [],
          kpis: { ...seed.dashboard_kpis },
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

        // Find matching transition
        const transition: WorkflowTransition | undefined = seedData.workflow_transitions.find(
          (t) =>
            t.entity_type === entityType &&
            t.from_status === currentStatus &&
            t.action_label === actionLabel
        );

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

            // Close linked persona tasks
            if (effect.includes('close originating persona_task')) {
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

            // Create voyage when manifest is released
            if (effect.includes('create Voyage') || effect.includes('create_voyage')) {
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
              }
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
        const toastTemplates = seedData.toast_templates;
        if (toastTemplates) {
          const templates = Array.isArray(toastTemplates)
            ? toastTemplates
            : Object.values(toastTemplates);
          const tpl = (templates as { key?: string; action_label?: string; title: string; body: string }[]).find(
            (t) => t.key === actionLabel || t.action_label === actionLabel
          );
          if (tpl) {
            get().pushToast({
              title: tpl.title,
              body: interpolateToast(tpl.body || '', entityId),
              variant: 'success',
            });
          } else {
            get().pushToast({
              title: `${entityType} Updated`,
              body: `${entityId} → ${newStatus}`,
              variant: 'success',
            });
          }
        }

        return true;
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
    }),
    {
      name: 'logistiq-demo-v3',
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
