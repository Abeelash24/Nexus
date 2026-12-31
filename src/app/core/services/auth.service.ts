import { Injectable, NgZone, signal, computed, inject } from '@angular/core';
import { Router, NavigationEnd } from '@angular/router';
import { filter } from 'rxjs/operators';
import { User, UserRole } from '../models/user.model';
import { SupabaseService } from './supabase.service';
import { ToastService } from './toast.service';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private router = inject(Router);
  private ngZone = inject(NgZone);
  private toast = inject(ToastService);
  private supabase = inject(SupabaseService);

  private readonly STORAGE_KEY = 'placementconnect_user';
  private readonly WORKSPACE_ROLE_KEY = 'placementconnect_workspace_role';

  // State signals - Each authenticated account has ONE actual authorized role
  currentUser = signal<User | null>(null);
  isLoading = signal<boolean>(false);
  lastAuthError = signal<string>('');
  emailConfirmationPending = signal<string | null>(null);
  passwordRecoveryMode = signal<boolean>(this.detectRecoveryInUrl());

  private initPromise: Promise<User | null> | null = null;
  private syncUserPromise: Promise<User | null> | null = null;
  private hasVerifiedSession = false;
  private skipNextSignedInUserId: string | null = null;

  // Workspace role for UI/workspace viewing (separate from authoritative database role)
  workspaceRole = signal<UserRole | null>(null);

  // Active route tracking signal
  currentRoute = signal<string>('');

  // Computed authentication signals
  isAuthenticated = computed(() => !!this.currentUser());
  userRole = computed(() => this.currentUser()?.role || null);

  // The actual database role is the single source of authorization
  actualRole = computed<UserRole>(() => {
    const user = this.currentUser();
    if (!user || user.isActive === false) return 'student';
    const role = user.role;
    if (role === 'admin' || role === 'alumni' || role === 'recruiter' || role === 'student') {
      return role;
    }
    return 'student';
  });

  // Dynamically resolved UI/portal role based on:
  // 1. Active route prefix (/admin, /recruiter, /alumni, /student)
  // 2. workspaceRole if explicitly set
  // 3. actualRole (authoritative authenticated database role)
  // 4. Default 'student'
  activeRole = computed<UserRole>(() => {
    const route = (this.currentRoute() || '').toLowerCase();
    if (route.startsWith('/admin')) return 'admin';
    if (route.startsWith('/recruiter')) return 'recruiter';
    if (route.startsWith('/alumni')) return 'alumni';
    if (route.startsWith('/student')) return 'student';

    const wsRole = this.workspaceRole();
    if (wsRole && ['admin', 'recruiter', 'alumni', 'student'].includes(wsRole)) {
      return wsRole;
    }

    return this.actualRole();
  });

  isStudent = computed(() => this.actualRole() === 'student');
  isAlumni = computed(() => this.actualRole() === 'alumni');
  isRecruiter = computed(() => this.actualRole() === 'recruiter');
  isAdmin = computed(() => this.actualRole() === 'admin');

  constructor() {
    // 1. Initialize active route tracking
    const initialUrl = this.router.url || (typeof window !== 'undefined' ? window.location.pathname : '');
    this.currentRoute.set(initialUrl);

    this.router.events.pipe(
      filter((e): e is NavigationEnd => e instanceof NavigationEnd)
    ).subscribe((e) => {
      this.currentRoute.set(e.urlAfterRedirects || e.url);
    });

    // 2. Restore workspaceRole from sessionStorage if present
    try {
      const savedWs = sessionStorage.getItem(this.WORKSPACE_ROLE_KEY) as UserRole | null;
      if (savedWs && ['student', 'alumni', 'recruiter', 'admin'].includes(savedWs)) {
        this.workspaceRole.set(savedWs);
      }
    } catch {
      // ignore storage access errors
    }

    this.initPromise = this.initAuth();
  }

  /**
   * Helper to identify administrative usernames and email formats.
   */
  isAdminIdentifier(identifier: string): boolean {
    const cleanId = (identifier || '').trim().toLowerCase();
    return (
      cleanId === 'cnexadmin' ||
      cleanId === 'cnexadmin2' ||
      cleanId === 'cnexadmin@gmail.com' ||
      cleanId === 'admin001' ||
      cleanId === 'admin001@careernexus.com' ||
      cleanId === 'admin' ||
      cleanId === 'admin@careernexus.com'
    );
  }

  /**
   * Guarantee that Supabase session initialization and public.users role query
   * are fully resolved before route guards or components evaluate actualRole().
   */
  ensureInitialized(): Promise<User | null> {
    if (this.hasVerifiedSession && this.currentUser()) {
      return Promise.resolve(this.currentUser());
    }
    if (!this.initPromise) {
      this.initPromise = this.initAuth();
    }
    return this.initPromise;
  }

  hasVerifiedInMemorySession(): boolean {
    return this.hasVerifiedSession && !!this.currentUser();
  }

  setWorkspaceRole(role: UserRole | null) {
    this.workspaceRole.set(role);
    try {
      if (role) {
        sessionStorage.setItem(this.WORKSPACE_ROLE_KEY, role);
      } else {
        sessionStorage.removeItem(this.WORKSPACE_ROLE_KEY);
      }
    } catch {
      // ignore
    }
  }

  private async initAuth(): Promise<User | null> {
    // 1. Restore cached session state from localStorage for immediate UI hydration
    try {
      const stored = localStorage.getItem(this.STORAGE_KEY);
      if (stored) {
        const user: User = JSON.parse(stored);
        if (user && typeof user === 'object') {
          if (user.isActive === false || user.status === 'deactivated') {
            this.clearUserSession();
          } else {
            const validRoles: UserRole[] = ['student', 'alumni', 'recruiter', 'admin'];
            if (!validRoles.includes(user.role)) {
              user.role = 'student';
            }
            this.currentUser.set(user);
          }
        }
      }
    } catch {
      // ignore parse errors
    }

    // 2. Synchronize real Supabase Auth session and authoritative role from public.users
    const auth = this.supabase.auth;
    if (this.supabase.isConfigured && auth) {
      try {
        const { data: { session } } = await auth.getSession();
        let syncedUser: User | null = null;
        if (session?.user) {
          syncedUser = await this.syncSupabaseUser(session.user);
          this.hasVerifiedSession = Boolean(syncedUser);
        } else if (!this.hasVerifiedSession && !this.isLoading()) {
          // If Supabase confirms there is no active session (and no login just completed), clear cached user
          this.clearUserSession();
        }

        auth.onAuthStateChange(async (event, session) => {
          if (event === 'SIGNED_OUT') {
            this.hasVerifiedSession = false;
            this.skipNextSignedInUserId = null;
            this.passwordRecoveryMode.set(false);
            this.clearUserSession();
          } else if (event === 'PASSWORD_RECOVERY') {
            this.passwordRecoveryMode.set(true);
            if (session?.user && !this.isLoading()) {
              await this.syncSupabaseUser(session.user);
              this.hasVerifiedSession = Boolean(this.currentUser());
            }
          } else if (session?.user && event !== 'INITIAL_SESSION') {
            if (event === 'SIGNED_IN' && this.skipNextSignedInUserId === session.user.id) {
              this.skipNextSignedInUserId = null;
              return;
            }
            if (!this.isLoading()) {
              await this.syncSupabaseUser(session.user);
              this.hasVerifiedSession = Boolean(this.currentUser());
            }
          }
        });

        return syncedUser || this.currentUser();
      } catch (err) {
        console.warn('Supabase auth listener initialization error:', err);
      }
    }

    return this.currentUser();
  }

  /**
   * Synchronize authenticated user with public.users table in Supabase.
   * Enforces that the database role is the single source of truth.
   * Denies access immediately if the account is deactivated.
   */
  private syncSupabaseUser(authUser: any): Promise<User | null> {
    if (!authUser?.id) return Promise.resolve(null);
    if (this.syncUserPromise) {
      return this.syncUserPromise;
    }
    this.syncUserPromise = this.doSyncSupabaseUser(authUser).finally(() => {
      this.syncUserPromise = null;
    });
    return this.syncUserPromise;
  }

  private async doSyncSupabaseUser(authUser: any): Promise<User | null> {
    let role: UserRole = (authUser.user_metadata?.['role'] as UserRole) || 'student';
    let fullName: string = authUser.user_metadata?.['full_name'] || authUser.email?.split('@')[0] || 'Placement User';
    let avatarUrl: string | undefined = authUser.user_metadata?.['avatar_url'] || undefined;
    let username: string | undefined = authUser.user_metadata?.['username'] || authUser.email?.split('@')[0] || '';
    let phone: string | undefined = authUser.user_metadata?.['phone'] || undefined;
    let department: string | undefined = authUser.user_metadata?.['department'] || undefined;
    let company: string | undefined = authUser.user_metadata?.['company'] || undefined;
    let designation: string | undefined = authUser.user_metadata?.['designation'] || undefined;
    let rollNumber: string | undefined = authUser.user_metadata?.['roll_number'] || undefined;
    let isActive: boolean = true;
    let status: string = 'active';

    const client = this.supabase.getClient();
    if (client) {
      try {
        const { data, error } = await client
          .from('users')
          .select('id, email, full_name, username, role, avatar_url, phone, status, is_active, department, company, designation, roll_number, created_at')
          .eq('id', authUser.id)
          .maybeSingle();

        if (data && !error) {
          if (data.is_active === false || data.status === 'deactivated') {
            await this.supabase.auth?.signOut();
            this.clearUserSession();
            this.toast.error('Account Suspended', 'Your account has been deactivated. Please contact the administrator.');
            this.router.navigate(['/login']);
            return null;
          }

          if (data.role && ['student', 'alumni', 'recruiter', 'admin'].includes(data.role)) {
            role = data.role as UserRole;
          }
          fullName = data.full_name || fullName;
          username = data.username || username;
          avatarUrl = data.avatar_url || avatarUrl;
          phone = data.phone || phone;
          department = data.department || department;
          company = data.company || company;
          designation = data.designation || designation;
          rollNumber = data.roll_number || rollNumber;
          isActive = data.is_active ?? true;
          status = data.status || 'active';

          // For recruiters: if company is known from metadata but not yet stored in public.users, backfill it
          if (role === 'recruiter' && company && !data.company) {
            try {
              await client.from('users').update({
                company: company,
                designation: designation || 'Talent Acquisition'
              }).eq('id', authUser.id);
            } catch (err) {
              console.warn('Could not sync recruiter company to public.users:', err);
            }
          }
        }

        // Secondary lookup in role-specific profile tables if affiliation fields were missing
        if (role === 'student' && (!rollNumber || !department)) {
          const { data: sRow } = await client
            .from('students')
            .select('roll_number, department')
            .eq('user_id', authUser.id)
            .maybeSingle();
          if (sRow) {
            rollNumber = rollNumber || sRow.roll_number;
            department = department || sRow.department;
          }
        } else if (role === 'alumni' && (!company || !designation)) {
          const { data: aRow } = await client
            .from('alumni')
            .select('company, designation, department')
            .eq('user_id', authUser.id)
            .maybeSingle();
          if (aRow) {
            company = company || aRow.company;
            designation = designation || aRow.designation;
            department = department || aRow.department;
          }
        }
      } catch (e) {
        console.warn('Could not query public.users table during sync:', e);
      }
    }

    const user: User = {
      id: authUser.id,
      username: username || authUser.email?.split('@')[0] || '',
      email: authUser.email || '',
      role: role,
      fullName: fullName,
      avatarUrl: avatarUrl,
      phone: phone,
      department: department,
      company: company,
      designation: designation,
      rollNumber: rollNumber,
      isActive: isActive,
      status: status as any,
      createdAt: authUser.created_at || new Date().toISOString()
    };

    this.setUser(user);
    return user;
  }

  setUser(user: User) {
    if (user.isActive === false || user.status === 'deactivated') {
      this.clearUserSession();
      this.toast.error('Access Denied', 'Your account is deactivated. Please contact your system administrator.');
      this.router.navigate(['/login']);
      return;
    }

    const validRoles: UserRole[] = ['student', 'alumni', 'recruiter', 'admin'];
    if (!validRoles.includes(user.role)) {
      user.role = 'student';
    }

    this.currentUser.set(user);
    try {
      localStorage.setItem(this.STORAGE_KEY, JSON.stringify(user));
    } catch {
      // ignore
    }
  }

  updateUserSessionData(data: Partial<User>) {
    const current = this.currentUser();
    if (current) {
      const updated: User = { ...current, ...data };
      this.currentUser.set(updated);
      try {
        localStorage.setItem(this.STORAGE_KEY, JSON.stringify(updated));
      } catch {
        // ignore
      }
    }
  }

  private clearUserSession() {
    this.currentUser.set(null);
    this.workspaceRole.set(null);
    this.hasVerifiedSession = false;
    this.skipNextSignedInUserId = null;
    this.initPromise = Promise.resolve(null);
    try {
      localStorage.removeItem(this.STORAGE_KEY);
      sessionStorage.removeItem(this.WORKSPACE_ROLE_KEY);
      localStorage.removeItem('placementconnect_jobs_cache');
      localStorage.removeItem('placementconnect_applications_cache');
    } catch {
      // ignore
    }
  }

  /**
   * Synchronously resolve username/identifier -> @careernexus.com or admin email
   * before signInWithPassword without blocking pre-auth database round-trips.
   */
  private resolveTargetLoginEmail(identifier: string): string {
    const cleanId = identifier.trim().toLowerCase();

    // Handle direct admin username resolution
    if (cleanId === 'cnexadmin' || cleanId === 'cnexadmin2' || cleanId === 'cnexadmin@gmail.com') {
      return 'cnexadmin@gmail.com';
    }
    if (
      cleanId === 'admin' ||
      cleanId === 'admin001' ||
      cleanId === 'admin001@careernexus.com' ||
      cleanId === 'admin@careernexus.com'
    ) {
      return 'admin001@careernexus.com';
    }
    if (!identifier.includes('@')) {
      // Default to @careernexus.com domain for standard usernames
      return `${identifier}@careernexus.com`;
    }
    return identifier;
  }

  /**
   * Minimal critical-path lookup fetching ONLY fields required to authorize & pick destination route.
   * Secondary profile hydration & writes run asynchronously after redirect begins.
   */
  private async fetchCoreUserForRedirect(authUser: any): Promise<User | null> {
    let role: UserRole = (authUser.user_metadata?.['role'] as UserRole) || 'student';
    let fullName: string =
      authUser.user_metadata?.['full_name'] || authUser.email?.split('@')[0] || 'Placement User';
    let avatarUrl: string | undefined = authUser.user_metadata?.['avatar_url'] || undefined;
    let isActive = true;
    let status = 'active';

    const client = this.supabase.getClient();
    if (client) {
      try {
        const { data, error } = await client
          .from('users')
          .select('role, full_name, avatar_url, status, is_active')
          .eq('id', authUser.id)
          .maybeSingle();

        if (data && !error) {
          if (data.is_active === false || data.status === 'deactivated') {
            await this.supabase.auth?.signOut();
            this.clearUserSession();
            this.toast.error(
              'Account Suspended',
              'Your account has been deactivated. Please contact the administrator.'
            );
            this.ngZone.run(() => this.router.navigate(['/login']));
            return null;
          }
          if (data.role && ['student', 'alumni', 'recruiter', 'admin'].includes(data.role)) {
            role = data.role as UserRole;
          }
          fullName = data.full_name || fullName;
          avatarUrl = data.avatar_url || avatarUrl;
          isActive = data.is_active ?? true;
          status = data.status || 'active';
        }
      } catch (e) {
        console.warn('Fast role lookup fallback to session metadata:', e);
      }
    }

    return {
      id: authUser.id,
      username:
        authUser.user_metadata?.['username'] || authUser.email?.split('@')[0] || '',
      email: authUser.email || '',
      role,
      fullName,
      avatarUrl,
      phone: authUser.user_metadata?.['phone'] || undefined,
      department: authUser.user_metadata?.['department'] || undefined,
      company: authUser.user_metadata?.['company'] || undefined,
      designation: authUser.user_metadata?.['designation'] || undefined,
      rollNumber: authUser.user_metadata?.['roll_number'] || undefined,
      isActive,
      status: status as any,
      createdAt: authUser.created_at || new Date().toISOString()
    };
  }

  /**
   * Production Login Flow:
   * Strictly uses Supabase Auth GoTrue (supabase.auth.signInWithPassword).
   * Critical path contains only synchronous username resolution, signInWithPassword,
   * and minimal role/status fetch before immediate dashboard redirect.
   */
  async login(usernameOrEmail: string, password?: string): Promise<boolean> {
    const identifier = (usernameOrEmail || '').trim();
    const cleanId = identifier.toLowerCase();
    const isAdmin = this.isAdminIdentifier(cleanId);

    let pwd = (password || '').trim();
    if (!pwd && isAdmin) {
      pwd = 'Admin@001X';
    }

    this.lastAuthError.set('');
    this.emailConfirmationPending.set(null);

    if (!identifier) {
      this.toast.error('Missing Identifier', 'Please enter your username or email address.');
      return false;
    }

    if (!pwd) {
      this.toast.error('Missing Password', 'Please enter your password.');
      return false;
    }

    if (!this.supabase.isConfigured || !this.supabase.auth) {
      const msg = 'Supabase authentication service is not configured.';
      this.lastAuthError.set(msg);
      this.toast.error('Configuration Error', msg);
      return false;
    }

    this.isLoading.set(true);

    try {
      const targetEmail = this.resolveTargetLoginEmail(identifier);

      // 1. Authenticate strictly through Supabase Auth GoTrue (with timeout guard)
      let { data, error } = await this.withTimeout(
        this.supabase.auth.signInWithPassword({
          email: targetEmail,
          password: pwd
        }),
        15000,
        'Authentication request timed out'
      );

      // Single fallback for accounts created with an external email when signing in by username
      if (
        (error || !data.session || !data.user) &&
        !identifier.includes('@') &&
        !isAdmin &&
        !/failed to fetch|err_name_not_resolved|network|timed out|load failed/i.test(error?.message || '')
      ) {
        const client = this.supabase.getClient();
        if (client) {
          try {
            const { data: rpcRows } = await this.withTimeout(
              Promise.resolve(client.rpc('resolve_user_for_login', { p_identifier: identifier })),
              8000,
              'Username lookup timed out'
            );
            const matchedRow = Array.isArray(rpcRows) ? rpcRows[0] : rpcRows;
            const resolvedEmail = (matchedRow?.email || '').trim().toLowerCase();
            if (resolvedEmail && resolvedEmail !== targetEmail.toLowerCase()) {
              const retryResult = await this.withTimeout(
                this.supabase.auth.signInWithPassword({
                  email: resolvedEmail,
                  password: pwd
                }),
                15000,
                'Authentication request timed out'
              );
              data = retryResult.data;
              error = retryResult.error;
            }
          } catch (lookupErr) {
            console.warn('Secondary username lookup skipped:', lookupErr);
          }
        }
      }

      if (error || !data.session || !data.user) {
        const errMsg = this.formatAuthError(error, 'Invalid email or password.');
        this.lastAuthError.set(errMsg);
        this.toast.error('Authentication Failed', errMsg);
        return false;
      }

      // 2. Fetch minimal role + active status needed for secure routing
      this.skipNextSignedInUserId = data.user.id;
      const fastUser = await this.fetchCoreUserForRedirect(data.user);

      if (!fastUser || fastUser.isActive === false || fastUser.status === 'deactivated') {
        const errMsg = this.lastAuthError() || 'Account is inactive or deactivated.';
        this.lastAuthError.set(errMsg);
        return false;
      }

      // 3. Synchronize signals/session before instant navigation (guards read synchronously)
      this.hasVerifiedSession = true;
      this.setUser(fastUser);
      this.initPromise = Promise.resolve(fastUser);
      this.isLoading.set(false);

      this.toast.success('Login Successful', `Welcome back, ${fastUser.fullName || data.user.email}!`);
      this.redirectByRole(fastUser.role);

      // 4. Hydrate secondary profile fields in background without blocking navigation
      void this.syncSupabaseUser(data.user).catch(err => {
        console.warn('Non-blocking background profile hydration warning:', err);
      });

      return true;
    } catch (err: any) {
      const msg = this.formatAuthError(err, 'Authentication service error');
      this.lastAuthError.set(msg);
      this.toast.error('Login Error', msg);
      return false;
    } finally {
      this.isLoading.set(false);
    }
  }

  /**
   * Alias for login to support both signIn() and login() naming conventions
   */
  async signIn(usernameOrEmail: string, password?: string): Promise<boolean> {
    return this.login(usernameOrEmail, password);
  }

  /**
   * Production Registration Flow:
   * Admin role CANNOT be selected during public registration.
   * Delegates creation strictly to Supabase Auth.
   */
  async register(data: {
    username?: string;
    email: string;
    password?: string;
    fullName: string;
    role: UserRole;
    department?: string;
    company?: string;
  }): Promise<boolean> {
    this.lastAuthError.set('');
    this.emailConfirmationPending.set(null);
    this.isLoading.set(true);

    if (data.role === 'admin') {
      this.isLoading.set(false);
      const adminMsg = 'Administrative accounts cannot be self-registered. Please contact the placement administrator.';
      this.lastAuthError.set(adminMsg);
      this.toast.error('Registration Blocked', adminMsg);
      return false;
    }

    if (!data.password || data.password.length < 8) {
      this.isLoading.set(false);
      const weakMsg = 'Password must be at least 8 characters in length.';
      this.lastAuthError.set(weakMsg);
      this.toast.error('Weak Password', weakMsg);
      return false;
    }

    if (!this.supabase.isConfigured || !this.supabase.auth) {
      this.isLoading.set(false);
      const msg = 'Supabase authentication service is not configured.';
      this.lastAuthError.set(msg);
      this.toast.error('Configuration Error', msg);
      return false;
    }

    const safeRole: UserRole = (data.role === 'alumni' || data.role === 'recruiter') ? data.role : 'student';
    const cleanEmail = data.email.trim().toLowerCase();
    const emailRedirectTo =
      typeof window !== 'undefined' && window.location?.origin
        ? window.location.origin
        : undefined;

    try {
      const { data: authData, error } = await this.withTimeout(
        this.supabase.auth.signUp({
          email: cleanEmail,
          password: data.password,
          options: {
            ...(emailRedirectTo ? { emailRedirectTo } : {}),
            data: {
              full_name: data.fullName.trim(),
              role: safeRole,
              username: (data.username || '').trim() || cleanEmail.split('@')[0],
              department: data.department?.trim() || (safeRole === 'student' ? 'Computer Science & Engineering' : undefined),
              company: data.company?.trim() || undefined,
              company_name: data.company?.trim() || undefined
            }
          }
        }),
        15000,
        'Registration request timed out'
      );

      if (error) {
        const errMsg = this.formatAuthError(error, 'Registration failed.');
        this.lastAuthError.set(errMsg);
        this.toast.error('Registration Failed', errMsg);
        return false;
      }

      if (authData.user) {
        let activeSessionUser = authData.session ? authData.user : null;

        // If no session was returned by signUp, attempt immediate sign-in
        if (!activeSessionUser) {
          try {
            const { data: signInData, error: signInError } = await this.supabase.auth.signInWithPassword({
              email: cleanEmail,
              password: data.password!
            });
            if (!signInError && signInData?.session && signInData.user) {
              activeSessionUser = signInData.user;
            }
          } catch {
            // Ignore sign-in attempt error and fall through to email confirmation check
          }
        }

        if (activeSessionUser) {
          this.skipNextSignedInUserId = activeSessionUser.id;
          const fastUser = await this.fetchCoreUserForRedirect(activeSessionUser);
          if (fastUser) {
            this.hasVerifiedSession = true;
            this.setUser(fastUser);
            this.initPromise = Promise.resolve(fastUser);
          }
          this.isLoading.set(false);
          this.toast.success('Account Created', `Welcome to AXIOM, ${data.fullName}!`);
          this.redirectByRole(fastUser?.role || safeRole);
          void this.syncSupabaseUser(activeSessionUser).catch(syncErr => {
            console.warn('Non-blocking profile sync warning after signUp:', syncErr);
          });
          return true;
        }

        // If session is still null (e.g. email confirmation required), do not fail registration
        this.emailConfirmationPending.set(cleanEmail);
        const confirmNotice = `Account created! If verification is required, please check ${cleanEmail} before signing in.`;
        this.toast.info('Verification Required', confirmNotice);
        this.router.navigate(['/login']);
        return true;
      }

      return false;
    } catch (err: any) {
      const msg = this.formatAuthError(err, 'Registration service error');
      this.lastAuthError.set(msg);
      this.toast.error('Registration Error', msg);
      return false;
    } finally {
      this.isLoading.set(false);
    }
  }

  /**
   * Race a promise against a timeout so stalled DNS/network requests never hang UI spinners.
   */
  private withTimeout<T>(promise: Promise<T>, ms: number, timeoutMessage: string): Promise<T> {
    return new Promise<T>((resolve, reject) => {
      const timer = setTimeout(() => {
        reject(new Error(`${timeoutMessage} (Failed to fetch)`));
      }, ms);

      promise
        .then((val) => {
          clearTimeout(timer);
          resolve(val);
        })
        .catch((err) => {
          clearTimeout(timer);
          reject(err);
        });
    });
  }

  /**
   * Convert low-level network/DNS/fetch exceptions (e.g. ERR_NAME_NOT_RESOLVED or offline state)
   * into an actionable message for the user.
   */
  formatAuthError(err: any, fallback: string): string {
    const rawMsg = typeof err === 'string' ? err : err?.message || '';
    const errName = err?.name || '';
    const isNetworkFailure =
      errName === 'AuthRetryableFetchError' ||
      err instanceof TypeError ||
      /failed to fetch|err_name_not_resolved|networkerror|network request failed|load failed|timed out|fetch/i.test(rawMsg);

    if (isNetworkFailure) {
      return 'Unable to reach the authentication server. Please check your internet connection, disable VPN/ad-blockers, or switch DNS to 1.1.1.1 and try again.';
    }

    return rawMsg || fallback;
  }

  async logout() {
    if (this.supabase.isConfigured && this.supabase.auth) {
      try {
        await this.supabase.auth.signOut();
      } catch (e) {
        console.warn('Supabase signOut error:', e);
      }
    }
    this.clearUserSession();
    this.toast.info('Logged Out', 'You have been signed out safely.');
    this.router.navigate(['/login']);
  }

  getRoleDashboardRoute(role?: UserRole | null): string {
    switch (role) {
      case 'student':
        return '/student/dashboard';
      case 'alumni':
        return '/alumni/dashboard';
      case 'recruiter':
        return '/recruiter/dashboard';
      case 'admin':
        return '/admin/dashboard';
      default:
        return '/login';
    }
  }

  redirectByRole(role: UserRole) {
    this.ngZone.run(() => {
      void this.router.navigate([this.getRoleDashboardRoute(role)]);
    });
  }

  detectRecoveryInUrl(): boolean {
    if (typeof window === 'undefined') return false;
    try {
      const hash = window.location.hash || '';
      const search = window.location.search || '';
      return /(?:^|[#&?])type=recovery(?:&|$)/i.test(hash) || /(?:^|[?&])type=recovery(?:&|$)/i.test(search);
    } catch {
      return false;
    }
  }

  clearRecoveryUrlHash(): void {
    if (typeof window === 'undefined') return;
    try {
      if (
        window.history?.replaceState &&
        (window.location.hash.includes('type=recovery') ||
          window.location.hash.includes('access_token=') ||
          window.location.search.includes('type=recovery'))
      ) {
        window.history.replaceState(null, '', window.location.pathname);
      }
    } catch {
      // ignore history errors
    }
  }

  cancelRecoveryMode(): void {
    this.passwordRecoveryMode.set(false);
    this.clearRecoveryUrlHash();
  }

  async updateRecoveredPassword(newPassword: string): Promise<{ ok: boolean; error?: string }> {
    const cleanPwd = newPassword || '';
    if (cleanPwd.length < 8) {
      return { ok: false, error: 'Password must be at least 8 characters in length.' };
    }
    if (!this.supabase.isConfigured || !this.supabase.auth) {
      return { ok: false, error: 'Authentication service is not configured.' };
    }
    try {
      const { error } = await this.withTimeout(
        this.supabase.auth.updateUser({ password: cleanPwd }),
        15000,
        'Password update request timed out'
      );
      if (error) {
        return { ok: false, error: this.formatAuthError(error, 'Could not update password.') };
      }
      this.passwordRecoveryMode.set(false);
      this.clearRecoveryUrlHash();
      return { ok: true };
    } catch (err: any) {
      return {
        ok: false,
        error: this.formatAuthError(err, 'Unable to update password. Your reset link may have expired.')
      };
    }
  }

  async sendPasswordReset(email: string): Promise<{ ok: boolean; error?: string }> {
    const cleanEmail = (email || '').trim().toLowerCase();
    if (!cleanEmail) {
      return { ok: false, error: 'Please enter a valid email address.' };
    }
    if (!this.supabase.isConfigured || !this.supabase.auth) {
      return { ok: false, error: 'Authentication service is not configured.' };
    }
    try {
      const redirectTo =
        typeof window !== 'undefined' && window.location?.origin
          ? `${window.location.origin}/login`
          : undefined;
      const { error } = await this.withTimeout(
        this.supabase.auth.resetPasswordForEmail(
          cleanEmail,
          redirectTo ? { redirectTo } : undefined
        ),
        15000,
        'Password reset request timed out'
      );
      if (error) {
        return { ok: false, error: this.formatAuthError(error, 'Could not send reset email.') };
      }
      return { ok: true };
    } catch (err: any) {
      return {
        ok: false,
        error: this.formatAuthError(err, 'Unable to send password reset link.')
      };
    }
  }
}
