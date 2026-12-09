// Which photograph slots show a real, approved photograph. A slot with no approved photograph shows nothing in the clean (default) build: no empty box, no caption.
// The review build (CASS_MARKERS=1) still shows the marked placeholder, so the missing photographs stay visible to the team.
import data from '../data/photos.json';
import { SHOW_MARKERS } from './markers';
interface Slot { id: string; caption: string | null; alt: string | null; src: string | null; approvedBy: string | null }
export const photoApproved = (slot: string, version: string): boolean => {
  const p = (data as { slots: Slot[] }).slots.find((s) => s.id === slot);
  return Boolean(p && p.src && p.alt && p.caption && p.approvedBy) && version !== 'plain';
};
// Shown in the page: approved, or (review build) a marked placeholder.
export const photoShown = (slot: string, version: string): boolean => SHOW_MARKERS || photoApproved(slot, version);
