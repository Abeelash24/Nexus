import { Injectable, inject, signal, computed } from '@angular/core';
import { toObservable } from '@angular/core/rxjs-interop';
import { Observable } from 'rxjs';
import {
  CareerDomain,
  CareerDomainRow,
  mapCareerDomainToRow,
  mapRowToCareerDomain,
  slugifyDomainTitle
} from '../models/career-domain.model';
import { DEFAULT_CAREER_DOMAINS } from '../data/career-domains.data';
import { SupabaseService } from './supabase.service';
import { AuthService } from './auth.service';
import { ToastService } from './toast.service';

@Injectable({
  providedIn: 'root'
})
export class CareerDomainService {
  private supabase = inject(SupabaseService);
  private authService = inject(AuthService);
  private toast = inject(ToastService);

  private readonly SELECTED_DOMAIN_KEY = 'careernexus_selected_domain_id';
  private readonly COMPLETED_SKILLS_KEY = 'careernexus_domain_completed_skills';

  // Core reactive signals
  private domainsSignal = signal<CareerDomain[]>([...DEFAULT_CAREER_DOMAINS]);
  private selectedDomainIdSignal = signal<string | null>(this.loadStoredSelectedDomainId());
  private completedSkillsMapSignal = signal<Record<string, string[]>>(this.loadStoredCompletedSkills());

  readonly isLoading = signal<boolean>(false);
  readonly isSaving = signal<boolean>(false);
  readonly usingFallback = signal<boolean>(true);
  readonly lastError = signal<string>('');

  // Public computed signals
  readonly domains = computed(() =>
    [...this.domainsSignal()].sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0))
  );

  readonly activeDomains = computed(() =>
    this.domains().filter(d => d.isActive)
  );

  readonly selectedDomainId = computed(() => this.selectedDomainIdSignal());

  readonly selectedDomain = computed<CareerDomain | null>(() => {
    const id = this.selectedDomainIdSignal();
    if (!id) return null;
    return this.activeDomains().find(d => d.id === id || d.slug === id)
      || this.domains().find(d => d.id === id || d.slug === id)
      || null;
  });

  readonly completedSkills = computed<string[]>(() => {
    const domain = this.selectedDomain();
    if (!domain) return [];
    return this.completedSkillsMapSignal()[domain.id] || [];
  });

  // Reactive Observable streams ($)
  readonly domains$: Observable<CareerDomain[]> = toObservable(this.domains);
  readonly activeDomains$: Observable<CareerDomain[]> = toObservable(this.activeDomains);
  readonly selectedDomain$: Observable<CareerDomain | null> = toObservable(this.selectedDomain);
  readonly completedSkills$: Observable<string[]> = toObservable(this.completedSkills);

  constructor() {
    this.loadDomains();
  }

  private loadStoredSelectedDomainId(): string | null {
    try {
      return localStorage.getItem(this.SELECTED_DOMAIN_KEY);
    } catch {
      return null;
    }
  }

  private loadStoredCompletedSkills(): Record<string, string[]> {
    try {
      const raw = localStorage.getItem(this.COMPLETED_SKILLS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          return parsed;
        }
      }
    } catch {
      // ignore parse errors
    }
    return {};
  }

  private saveCompletedSkillsMap(map: Record<string, string[]>) {
    this.completedSkillsMapSignal.set(map);
    try {
      localStorage.setItem(this.COMPLETED_SKILLS_KEY, JSON.stringify(map));
    } catch {
      // ignore storage quota errors
    }
  }

  async loadDomains(): Promise<CareerDomain[]> {
    this.isLoading.set(true);
    this.lastError.set('');

    const client = this.supabase.getClient();
    if (!this.supabase.isConfigured || !client) {
      this.domainsSignal.set([...DEFAULT_CAREER_DOMAINS]);
      this.usingFallback.set(true);
      this.isLoading.set(false);
      return this.domains();
    }

    try {
      const { data, error } = await client
        .from('career_domains')
        .select('*')
        .order('sort_order', { ascending: true })
        .order('created_at', { ascending: true });

      if (error) {
        console.warn('[CareerDomainService] Falling back to default 12 domains:', error.message);
        this.domainsSignal.set([...DEFAULT_CAREER_DOMAINS]);
        this.usingFallback.set(true);
        return this.domains();
      }

      if (!data || data.length === 0) {
        this.domainsSignal.set([...DEFAULT_CAREER_DOMAINS]);
        this.usingFallback.set(true);
        return this.domains();
      }

      const mapped = (data as CareerDomainRow[]).map(row => mapRowToCareerDomain(row));
      this.domainsSignal.set(mapped);
      this.usingFallback.set(false);
      return this.domains();
    } catch (err: any) {
      console.warn('[CareerDomainService] Unexpected error loading domains, using fallback:', err?.message || err);
      this.domainsSignal.set([...DEFAULT_CAREER_DOMAINS]);
      this.usingFallback.set(true);
      return this.domains();
    } finally {
      this.isLoading.set(false);
    }
  }

  async selectDomain(domainId: string | null): Promise<void> {
    this.selectedDomainIdSignal.set(domainId);
    try {
      if (domainId) {
        localStorage.setItem(this.SELECTED_DOMAIN_KEY, domainId);
      } else {
        localStorage.removeItem(this.SELECTED_DOMAIN_KEY);
      }
    } catch {
      // ignore
    }

    // Non-blocking sync of target_domain to public.users when logged in
    if (domainId) {
      const userId = this.authService.currentUser()?.id;
      const client = this.supabase.getClient();
      if (userId && client) {
        try {
          const domain = this.domains().find(d => d.id === domainId || d.slug === domainId);
          await client
            .from('users')
            .update({ target_domain: domain?.title || domainId })
            .eq('id', userId);
        } catch {
          // Non-blocking: ignore if column doesn't exist or RLS rejects
        }
      }
    }
  }

  toggleSkillCompleted(domainId: string, skillName: string): void {
    const current = { ...this.completedSkillsMapSignal() };
    const existing = new Set(current[domainId] || []);
    if (existing.has(skillName)) {
      existing.delete(skillName);
    } else {
      existing.add(skillName);
    }
    current[domainId] = Array.from(existing);
    this.saveCompletedSkillsMap(current);
  }

  isSkillCompleted(domainId: string, skillName: string): boolean {
    return (this.completedSkillsMapSignal()[domainId] || []).includes(skillName);
  }

  getDomainReadinessPct(domain: CareerDomain | null, extraStudentSkills: string[] = []): number {
    if (!domain || !domain.skills || domain.skills.length === 0) return 0;
    const completed = new Set((this.completedSkillsMapSignal()[domain.id] || []).map(s => s.toLowerCase().trim()));
    const profileSkills = new Set((extraStudentSkills || []).map(s => s.toLowerCase().trim()));

    let matched = 0;
    for (const skill of domain.skills) {
      const lower = skill.name.toLowerCase().trim();
      if (completed.has(lower) || Array.from(profileSkills).some(ps => lower.includes(ps) || ps.includes(lower))) {
        matched++;
      }
    }
    return Math.round((matched / domain.skills.length) * 100);
  }

  // =========================================================================
  // ADMIN CRUD OPERATIONS (Supabase public.career_domains + local sync)
  // =========================================================================

  async createDomain(domainInput: Omit<CareerDomain, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }): Promise<CareerDomain | null> {
    this.isSaving.set(true);
    this.lastError.set('');

    const slug = slugifyDomainTitle(domainInput.slug || domainInput.title);
    const maxSort = this.domains().reduce((max, d) => Math.max(max, d.sortOrder || 0), 0);
    const newDomain: CareerDomain = {
      ...domainInput,
      id: domainInput.id?.trim() || slug,
      slug,
      sortOrder: typeof domainInput.sortOrder === 'number' && domainInput.sortOrder > 0 ? domainInput.sortOrder : maxSort + 1
    };

    const client = this.supabase.getClient();
    if (!client) {
      this.toast.error('Database Unavailable', 'Supabase client is not configured.');
      this.isSaving.set(false);
      return null;
    }

    try {
      const row = mapCareerDomainToRow(newDomain);
      const { data, error } = await client
        .from('career_domains')
        .insert([row])
        .select()
        .single();

      if (error) {
        this.lastError.set(error.message);
        this.toast.error('Create Domain Failed', error.message);
        return null;
      }

      const created = mapRowToCareerDomain(data as CareerDomainRow);
      this.domainsSignal.update(list => [...list.filter(d => d.id !== created.id), created]);
      this.usingFallback.set(false);
      this.toast.success('Domain Created', `"${created.title}" is now saved to Supabase.`);
      return created;
    } catch (err: any) {
      const msg = err?.message || 'Unexpected error creating domain.';
      this.lastError.set(msg);
      this.toast.error('Create Domain Error', msg);
      return null;
    } finally {
      this.isSaving.set(false);
    }
  }

  async updateDomain(id: string, partial: Partial<CareerDomain>): Promise<CareerDomain | null> {
    this.isSaving.set(true);
    this.lastError.set('');

    const existing = this.domains().find(d => d.id === id);
    if (!existing) {
      this.toast.error('Not Found', 'Domain could not be found.');
      this.isSaving.set(false);
      return null;
    }

    const merged: CareerDomain = {
      ...existing,
      ...partial,
      id,
      slug: partial.slug ? slugifyDomainTitle(partial.slug) : existing.slug
    };

    const client = this.supabase.getClient();
    if (!client) {
      this.toast.error('Database Unavailable', 'Supabase client is not configured.');
      this.isSaving.set(false);
      return null;
    }

    try {
      const row = mapCareerDomainToRow(merged);
      const { data, error } = await client
        .from('career_domains')
        .update({
          ...row,
          updated_at: new Date().toISOString()
        })
        .eq('id', id)
        .select()
        .single();

      if (error) {
        this.lastError.set(error.message);
        this.toast.error('Update Domain Failed', error.message);
        return null;
      }

      const updated = mapRowToCareerDomain(data as CareerDomainRow);
      this.domainsSignal.update(list => list.map(d => (d.id === id ? updated : d)));
      this.usingFallback.set(false);
      this.toast.success('Domain Updated', `"${updated.title}" has been updated.`);
      return updated;
    } catch (err: any) {
      const msg = err?.message || 'Unexpected error updating domain.';
      this.lastError.set(msg);
      this.toast.error('Update Domain Error', msg);
      return null;
    } finally {
      this.isSaving.set(false);
    }
  }

  async deleteDomain(id: string): Promise<boolean> {
    this.isSaving.set(true);
    this.lastError.set('');

    const client = this.supabase.getClient();
    if (!client) {
      this.toast.error('Database Unavailable', 'Supabase client is not configured.');
      this.isSaving.set(false);
      return false;
    }

    try {
      const { error } = await client
        .from('career_domains')
        .delete()
        .eq('id', id);

      if (error) {
        this.lastError.set(error.message);
        this.toast.error('Delete Failed', error.message);
        return false;
      }

      this.domainsSignal.update(list => list.filter(d => d.id !== id));
      if (this.selectedDomainIdSignal() === id) {
        this.selectDomain(null);
      }
      this.toast.success('Domain Deleted', 'Career domain removed from catalog.');
      return true;
    } catch (err: any) {
      const msg = err?.message || 'Unexpected error deleting domain.';
      this.lastError.set(msg);
      this.toast.error('Delete Error', msg);
      return false;
    } finally {
      this.isSaving.set(false);
    }
  }

  async duplicateDomain(domain: CareerDomain): Promise<CareerDomain | null> {
    const suffix = Math.floor(100 + Math.random() * 900);
    const copyTitle = `${domain.title} (Copy)`;
    const copySlug = slugifyDomainTitle(`${domain.slug}-copy-${suffix}`);
    return this.createDomain({
      ...domain,
      id: copySlug,
      slug: copySlug,
      title: copyTitle,
      isActive: false
    });
  }

  async toggleDomainStatus(id: string, isActive: boolean): Promise<boolean> {
    const updated = await this.updateDomain(id, { isActive });
    return !!updated;
  }

  async moveDomain(id: string, direction: 'up' | 'down'): Promise<boolean> {
    const ordered = this.domains();
    const index = ordered.findIndex(d => d.id === id);
    if (index === -1) return false;
    const swapIndex = direction === 'up' ? index - 1 : index + 1;
    if (swapIndex < 0 || swapIndex >= ordered.length) return false;

    const current = ordered[index];
    const target = ordered[swapIndex];
    const currentOrder = current.sortOrder ?? index + 1;
    const targetOrder = target.sortOrder ?? swapIndex + 1;
    const newCurrentOrder = currentOrder === targetOrder ? (direction === 'up' ? currentOrder - 1 : currentOrder + 1) : targetOrder;
    const newTargetOrder = currentOrder === targetOrder ? currentOrder : currentOrder;

    const client = this.supabase.getClient();
    if (!client) return false;

    try {
      await Promise.all([
        client.from('career_domains').update({ sort_order: newCurrentOrder }).eq('id', current.id),
        client.from('career_domains').update({ sort_order: newTargetOrder }).eq('id', target.id)
      ]);
      this.domainsSignal.update(list =>
        list.map(d => {
          if (d.id === current.id) return { ...d, sortOrder: newCurrentOrder };
          if (d.id === target.id) return { ...d, sortOrder: newTargetOrder };
          return d;
        })
      );
      return true;
    } catch (err: any) {
      this.toast.error('Reorder Failed', err?.message || 'Could not update sort order.');
      return false;
    }
  }

  async reorderDomains(orderedIds: string[]): Promise<boolean> {
    if (!orderedIds || orderedIds.length === 0) return false;
    const client = this.supabase.getClient();
    if (!client) return false;

    try {
      await Promise.all(
        orderedIds.map((id, idx) =>
          client.from('career_domains').update({ sort_order: idx + 1 }).eq('id', id)
        )
      );
      const orderMap = new Map(orderedIds.map((id, idx) => [id, idx + 1]));
      this.domainsSignal.update(list =>
        list.map(d => (orderMap.has(d.id) ? { ...d, sortOrder: orderMap.get(d.id)! } : d))
      );
      this.toast.success('Order Saved', 'Career domain display order updated.');
      return true;
    } catch (err: any) {
      this.toast.error('Reorder Failed', err?.message || 'Could not persist domain order.');
      return false;
    }
  }

  async seedDefaultDomains(): Promise<boolean> {
    this.isSaving.set(true);
    this.lastError.set('');

    const client = this.supabase.getClient();
    if (!client) {
      this.toast.error('Database Unavailable', 'Supabase client is not configured.');
      this.isSaving.set(false);
      return false;
    }

    try {
      const rows = DEFAULT_CAREER_DOMAINS.map(d => mapCareerDomainToRow(d));
      const { data, error } = await client
        .from('career_domains')
        .upsert(rows, { onConflict: 'id' })
        .select();

      if (error) {
        this.lastError.set(error.message);
        this.toast.error('Seed Failed', error.message);
        return false;
      }

      if (data && data.length > 0) {
        this.domainsSignal.set((data as CareerDomainRow[]).map(mapRowToCareerDomain));
      } else {
        await this.loadDomains();
      }
      this.usingFallback.set(false);
      this.toast.success('Default 12 Domains Seeded', 'All 12 built-in career domains are now synced in Supabase.');
      return true;
    } catch (err: any) {
      const msg = err?.message || 'Could not seed default domains.';
      this.lastError.set(msg);
      this.toast.error('Seed Error', msg);
      return false;
    } finally {
      this.isSaving.set(false);
    }
  }
}
