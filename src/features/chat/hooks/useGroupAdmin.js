import { useMemo, useState } from 'react';
import { confirmDialog } from '../../../components/ConfirmDialog';
import * as api from '../../../api/plans';
import { forgetInviteLink } from '../../plans/planInviteLink';

function showError(e) {
  confirmDialog({
    title: 'Something went wrong',
    message: e?.response?.data?.message || 'Please try again.',
    confirmLabel: 'OK',
    cancelLabel: null,
  });
}

/**
 * Group admin actions with their confirmations (WhatsApp wording). Each
 * one reloads the group when it's done; the server re-checks every
 * permission, so the app never relies on its own copy of who's an admin.
 */
export function useGroupAdmin(planId, reload) {
  const [busyId, setBusyId] = useState(null); // a member / request being changed
  const [savingSettings, setSavingSettings] = useState(false);

  return useMemo(() => {
    const run = async (id, fn) => {
      setBusyId(id ? String(id) : null);
      try {
        await fn();
        await reload();
      } catch (e) {
        showError(e);
      } finally {
        setBusyId(null);
      }
    };
    const first = (m) => (m.name || 'this member').split(' ')[0];

    return {
      busyId,
      savingSettings,
      makeAdmin: (m) => run(m._id, () => api.makePlanAdmin(planId, m._id)),
      dismissAdmin: async (m) => {
        const ok = await confirmDialog({
          title: `Dismiss ${first(m)} as admin?`,
          message: `${first(m)} will stay in the group as a member.`,
          confirmLabel: 'Dismiss',
        });
        if (ok) run(m._id, () => api.dismissPlanAdmin(planId, m._id));
      },
      remove: async (m) => {
        const ok = await confirmDialog({
          title: `Remove ${first(m)}?`,
          message: `${first(m)} will be removed from this group chat and the trip plan.`,
          confirmLabel: 'Remove',
        });
        if (ok) run(m._id, () => api.removePlanMember(planId, m._id));
      },
      approve: (r) => run(r._id, () => api.approvePlanRequest(planId, r._id)),
      decline: (r) => run(r._id, () => api.declinePlanRequest(planId, r._id)),
      saveSettings: async (patch) => {
        setSavingSettings(true);
        try {
          await api.updatePlanSettings(planId, patch);
          await reload();
        } catch (e) {
          showError(e);
        } finally {
          setSavingSettings(false);
        }
      },
      resetLink: async () => {
        const ok = await confirmDialog({
          title: 'Reset invite link?',
          message: 'Links you’ve shared stop working. You can share a new one right away.',
          confirmLabel: 'Reset link',
        });
        if (!ok) return;
        try {
          await api.resetPlanInvites(planId);
          forgetInviteLink(planId);
          confirmDialog({
            title: 'Invite link reset',
            message: 'Old links no longer work.',
            confirmLabel: 'OK',
            cancelLabel: null,
          });
        } catch (e) {
          showError(e);
        }
      },
      saveInfo: async (info) => {
        await api.updatePlanInfo(planId, info);
        await reload();
      },
    };
  }, [planId, reload, busyId, savingSettings]);
}
