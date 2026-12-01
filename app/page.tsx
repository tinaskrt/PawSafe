'use client';

import {useEffect, useState} from 'react';
import type {FormEvent} from 'react';
import type {User} from '@supabase/supabase-js';
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Bell,
  CheckCircle2,
  Compass,
  FolderHeart,
  Heart,
  Home,
  Info,
  LogIn,
  LogOut,
  MapPin,
  MessageCircle,
  MoreVertical,
  PawPrint,
  Plus,
  PlusCircle,
  Search,
  ShieldCheck,
  Sparkles,
  Trash2,
  UserCircle,
  Users,
  X,
} from 'lucide-react';
import {db, configured} from '../lib/db';

type Report = {
  id: string;
  owner_id: string;
  category: string;
  animal: string;
  title: string;
  description: string;
  location: string;
  contact_info: string | null;
  condition: string;
  photo_path: string | null;
  status: string;
  created_at: string;
};

type Comment = {
  id: string;
  owner_id: string;
  body: string;
  created_at: string;
};

type Notice = {
  id: string;
  report_id: string;
  message: string;
  read: boolean;
  created_at: string;
};

type ToastItem = {
  id: number;
  kind: 'success' | 'error' | 'info';
  text: string;
};

type ModalState =
  | {type: 'delete-report'; report: Report}
  | {type: 'delete-comment'; comment: Comment}
  | {type: 'sign-out'}
  | {type: 'auth-required'; reason: string}
  | {type: 'photo-zoom'; url: string; title: string}
  | null;

const blank = {
  category: 'Stray',
  animal: 'Dog',
  title: '',
  description: '',
  location: '',
  contact_info: '',
  condition: 'Unknown',
  status: 'Active',
};

const formatDate = (s: string) =>
  new Date(s).toLocaleDateString(undefined, {month: 'short', day: 'numeric', year: 'numeric'});

const contactHref = (s: string) => {
  const v = s.trim();
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) return `mailto:${v}`;
  if (/^[+\d][\d\s().-]{5,}$/.test(v)) return `tel:${v.replace(/[^\d+]/g, '')}`;
  return '';
};

const categoryBadgeClass = (cat: string) => {
  if (cat === 'Lost') return 'bg-amber-100 text-amber-900 border-amber-200';
  if (cat === 'Found') return 'bg-emerald-100 text-emerald-900 border-emerald-200';
  return 'bg-sky-100 text-sky-900 border-sky-200';
};

const statusBadgeClass = (st: string) => {
  if (st === 'Resolved') return 'bg-slate-100 text-slate-700 border-slate-200';
  if (st === 'In Progress') return 'bg-orange-100 text-orange-900 border-orange-200';
  return 'bg-emerald-50 text-forest border-emerald-200';
};

const statusDotClass = (st: string) => {
  if (st === 'Resolved') return 'bg-slate-400';
  if (st === 'In Progress') return 'bg-orange-500';
  return 'bg-emerald-600';
};

function Photo({
  path,
  detail = false,
  onZoom,
}: {
  path: string | null;
  detail?: boolean;
  onZoom?: (url: string) => void;
}) {
  const [url, setUrl] = useState('');

  useEffect(() => {
    let live = true;
    setUrl('');
    if (path && configured) {
      db.storage
        .from('report-photos')
        .createSignedUrl(path, 3600)
        .then(({data}) => {
          if (live) setUrl(data?.signedUrl || '');
        });
    }
    return () => {
      live = false;
    };
  }, [path]);

  const frameClass = detail
    ? 'aspect-[4/3] sm:aspect-[16/10] max-h-[420px] w-full rounded-2xl overflow-hidden bg-sage/70'
    : 'aspect-[4/3] sm:aspect-[16/10] w-full overflow-hidden bg-sage/70';

  if (url) {
    if (detail && onZoom) {
      return (
        <button
          type="button"
          onClick={() => onZoom(url)}
          aria-label="View full-size animal photo"
          className={`${frameClass} group relative block cursor-zoom-in text-left`}
        >
          <img src={url} alt="Reported animal" className="h-full w-full object-cover object-[50%_25%]" />
          <span className="absolute bottom-3 right-3 rounded-full bg-ink/75 px-3 py-1 text-xs font-semibold text-white opacity-90 backdrop-blur-sm transition-opacity group-hover:opacity-100">
            Tap to zoom
          </span>
        </button>
      );
    }
    return (
      <div className={frameClass}>
        <img
          src={url}
          alt="Reported animal"
          loading={detail ? 'eager' : 'lazy'}
          className={`h-full w-full object-cover object-[50%_25%] ${
            detail ? '' : 'transition-transform duration-300 group-hover:scale-[1.03] motion-reduce:transition-none'
          }`}
        />
      </div>
    );
  }

  return (
    <div className={`${frameClass} grid place-items-center text-forest/40`}>
      <PawPrint size={detail ? 56 : 40} aria-hidden="true" />
    </div>
  );
}

export default function Page() {
  const [user, setUser] = useState<User | null>(null);
  const [page, setPage] = useState('Home');
  const [reports, setReports] = useState<Report[]>([]);
  const [reportsLoading, setReportsLoading] = useState(true);
  const [notices, setNotices] = useState<Notice[]>([]);
  const [comments, setComments] = useState<Comment[]>([]);
  const [selected, setSelected] = useState('');
  const [editing, setEditing] = useState<Report | null>(null);
  const [form, setForm] = useState(blank);
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('All');
  const [animal, setAnimal] = useState('All');
  const [status, setStatus] = useState('All');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [comment, setComment] = useState('');
  const [busy, setBusy] = useState(false);
  const [ready, setReady] = useState(false);
  const [commentMenu, setCommentMenu] = useState('');
  const [editingComment, setEditingComment] = useState('');
  const [commentEditText, setCommentEditText] = useState('');
  const [aiWait, setAiWait] = useState(0);
  const [lastAi, setLastAi] = useState('');
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [modal, setModal] = useState<ModalState>(null);

  const notify = (text: string, kind: 'success' | 'error' | 'info' = 'info') => {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    setToasts(old => [...old.slice(-2), {id, kind, text}]);
    setTimeout(() => {
      setToasts(old => old.filter(t => t.id !== id));
    }, 4500);
  };

  useEffect(() => {
    if (!modal) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setModal(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [modal]);

  useEffect(() => {
    if (aiWait <= 0) return;
    const t = setTimeout(() => setAiWait(v => v - 1), 1000);
    return () => clearTimeout(t);
  }, [aiWait]);

  useEffect(() => {
    if (!file) {
      setPreviewUrl('');
      return;
    }
    const nextUrl = URL.createObjectURL(file);
    setPreviewUrl(nextUrl);
    return () => URL.revokeObjectURL(nextUrl);
  }, [file]);

  const go = (nextPage: string) => {
    setPage(nextPage);
    if (typeof window !== 'undefined') window.scrollTo({top: 0, behavior: 'smooth'});
  };

  useEffect(() => {
    if (!configured) {
      setReady(true);
      setReportsLoading(false);
      return;
    }
    db.auth.getSession().then(({data}) => {
      setUser(data.session?.user || null);
      setReady(true);
    });
    const {data} = db.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user || null);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  async function refresh(activeUser: User | null = user) {
    if (!configured) return;
    const {data, error} = await db.from('reports').select('*').order('created_at', {ascending: false});
    setReportsLoading(false);
    if (error) notify(error.message, 'error');
    else setReports(data || []);

    if (activeUser) {
      const n = await db.from('notifications').select('*').order('created_at', {ascending: false});
      setNotices(n.data || []);
    } else {
      setNotices([]);
    }
  }

  useEffect(() => {
    if (user) {
      setName(user.user_metadata.display_name || '');
      setEmail(user.email || '');
    } else {
      setNotices([]);
    }
    if (!configured) return;
    void refresh(user);
    const timer = setInterval(() => {
      void refresh(user);
    }, 30000);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  useEffect(() => {
    if (!configured || !selected) return;
    db.from('comments')
      .select('*')
      .eq('report_id', selected)
      .order('created_at')
      .then(({data, error}) => {
        setComments(data || []);
        if (error) notify(error.message, 'error');
      });
  }, [selected, user?.id, page]);

  const detail = reports.find(r => r.id === selected);
  const mine = reports.filter(r => r.owner_id === user?.id);
  const unreadCount = notices.filter(n => !n.read).length;

  const openReport = (id: string) => {
    setSelected(id);
    setComments([]);
    setCommentMenu('');
    setEditingComment('');
    go('Report Details');
  };

  const startCreate = (kind = 'Stray') => {
    if (!user) {
      setModal({type: 'auth-required', reason: 'Sign in to submit an animal report to the community feed.'});
      return;
    }
    setEditing(null);
    setForm({...blank, category: kind});
    setFile(null);
    setLastAi('');
    go('Create Report');
  };

  const openMyReports = () => {
    if (!user) {
      setModal({type: 'auth-required', reason: 'Sign in to view and manage the reports you have submitted.'});
      return;
    }
    go('My Reports');
  };

  const startEdit = (r: Report) => {
    setEditing(r);
    setForm({
      category: r.category,
      animal: r.animal,
      title: r.title,
      description: r.description,
      location: r.location,
      contact_info: r.contact_info || '',
      condition: r.condition,
      status: r.status,
    });
    setFile(null);
    setLastAi('');
    go('Create Report');
  };

  async function run(fn: () => Promise<void>) {
    setBusy(true);
    try {
      await fn();
    } catch (e) {
      notify(e instanceof Error ? e.message : String(e), 'error');
    } finally {
      setBusy(false);
    }
  }

  async function handleAuth(e: FormEvent) {
    e.preventDefault();
    await run(async () => {
      if (!configured) throw Error('Configure Supabase in .env.local first.');
      const isRegister = page === 'Register';
      const result = isRegister
        ? await db.auth.signUp({email, password, options: {data: {display_name: name}}})
        : await db.auth.signInWithPassword({email, password});
      if (result.error) throw result.error;
      if (result.data.session) {
        notify(isRegister ? 'Account created. Welcome to PawSafe!' : 'Signed in successfully.', 'success');
        go('Home');
      } else {
        notify('Check your email to confirm your account, then sign in.', 'info');
      }
    });
  }

  async function saveReport(e: FormEvent) {
    e.preventDefault();
    if (!user) return;
    await run(async () => {
      if (editing && editing.owner_id !== user.id) {
        throw Error('Only the person who posted this report can change its status.');
      }
      let path = editing?.photo_path || null;
      let uploaded: string | null = null;
      if (file) {
        if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 5242880) {
          throw Error('Choose a JPG, PNG or WebP image under 5 MB.');
        }
        uploaded = `${user.id}/${crypto.randomUUID()}.${file.type.split('/')[1]}`;
        const up = await db.storage.from('report-photos').upload(uploaded, file);
        if (up.error) throw up.error;
        path = uploaded;
      }
      const values = {
        ...form,
        status: editing ? form.status : 'Active',
        title: form.title.trim(),
        description: form.description.trim(),
        location: form.location.trim(),
        contact_info: form.contact_info.trim() || null,
        photo_path: path,
        owner_id: user.id,
      };
      const result = editing
        ? await db.from('reports').update(values).eq('id', editing.id).eq('owner_id', user.id)
        : await db.from('reports').insert(values);
      if (result.error) {
        if (uploaded) await db.storage.from('report-photos').remove([uploaded]);
        throw result.error;
      }
      if (uploaded && editing?.photo_path) {
        await db.storage.from('report-photos').remove([editing.photo_path]);
      }
      await refresh(user);
      notify(editing ? 'Report changes saved.' : 'Report published to Community!', 'success');
      go('My Reports');
    });
  }

  async function handleAssist() {
    const payload = {
      category: form.category,
      animal: form.animal.trim(),
      condition: form.condition.trim(),
      title: form.title.trim(),
      location: form.location.trim(),
    };
    const key = JSON.stringify(payload);
    if (key === lastAi && form.description.trim()) {
      notify('Update report details above before generating a new AI draft.', 'info');
      return;
    }
    await run(async () => {
      const {data} = await db.auth.getSession();
      const res = await fetch('/api/assist', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${data.session?.access_token || ''}`,
        },
        body: key,
      });
      const result = await res.json();
      if (!res.ok) throw Error(result.error);
      setForm(f => ({...f, description: result.text}));
      setLastAi(key);
      setAiWait(20);
      notify('AI description generated. Review before publishing.', 'success');
    });
  }

  async function executeDeleteReport(r: Report) {
    setModal(null);
    await run(async () => {
      const {error} = await db.from('reports').delete().eq('id', r.id);
      if (error) throw error;
      if (r.photo_path) await db.storage.from('report-photos').remove([r.photo_path]);
      await refresh(user);
      notify('Report deleted.', 'success');
      go('My Reports');
    });
  }

  async function postComment(e: FormEvent) {
    e.preventDefault();
    if (!user || !comment.trim()) return;
    await run(async () => {
      const {error} = await db.from('comments').insert({
        report_id: selected,
        owner_id: user.id,
        body: comment.trim(),
      });
      if (error) throw error;
      setComment('');
      const result = await db.from('comments').select('*').eq('report_id', selected).order('created_at');
      setComments(result.data || []);
      notify('Update posted.', 'success');
    });
  }

  async function saveCommentEdit(e: FormEvent, id: string) {
    e.preventDefault();
    if (!user || !commentEditText.trim()) return;
    await run(async () => {
      const {data, error} = await db
        .from('comments')
        .update({body: commentEditText.trim()})
        .eq('id', id)
        .eq('owner_id', user.id)
        .select('id')
        .single();
      if (error || !data) throw error || Error('Unable to update comment.');
      setComments(old => old.map(item => (item.id === id ? {...item, body: commentEditText.trim()} : item)));
      setEditingComment('');
      setCommentEditText('');
      notify('Comment updated.', 'success');
    });
  }

  async function executeDeleteComment(c: Comment) {
    setModal(null);
    if (!user) return;
    await run(async () => {
      const {error} = await db.from('comments').delete().eq('id', c.id).eq('owner_id', user.id);
      if (error) throw error;
      setComments(old => old.filter(x => x.id !== c.id));
      notify('Comment deleted.', 'success');
    });
  }

  async function executeSignOut() {
    setModal(null);
    await run(async () => {
      const {error} = await db.auth.signOut();
      if (error) throw error;
      notify('Signed out.', 'info');
      go('Home');
    });
  }

  const filtered = reports.filter(r => {
    const kind = r.animal.trim().toLowerCase();
    const matchAnimal =
      animal === 'All' || (animal === 'Other' ? kind !== 'dog' && kind !== 'cat' : kind === animal.toLowerCase());
    const haystack = `${r.title} ${r.location} ${r.animal} ${r.description}`.toLowerCase();
    return (
      (category === 'All' || r.category === category) &&
      matchAnimal &&
      (status === 'All' || r.status === status) &&
      haystack.includes(query.trim().toLowerCase())
    );
  });

  const hasFilters = category !== 'All' || animal !== 'All' || status !== 'All' || Boolean(query.trim());

  const clearFilters = () => {
    setQuery('');
    setCategory('All');
    setAnimal('All');
    setStatus('All');
  };

  const renderCard = (r: Report, own = false) => (
    <article
      key={r.id}
      className="group flex flex-col overflow-hidden rounded-2xl border border-emerald-950/10 bg-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-forest/35 hover:shadow-lg motion-reduce:transition-none"
    >
      <button
        type="button"
        onClick={() => openReport(r.id)}
        className="relative block w-full cursor-pointer text-left"
        aria-label={`Open report: ${r.title}`}
      >
        <Photo path={r.photo_path} />
        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          <span
            className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold shadow-sm ${categoryBadgeClass(
              r.category
            )}`}
          >
            {r.category}
          </span>
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold shadow-sm ${statusBadgeClass(
              r.status
            )}`}
          >
            <span className={`h-1.5 w-1.5 rounded-full ${statusDotClass(r.status)}`} aria-hidden="true" />
            {r.status}
          </span>
        </div>
      </button>

      <div className="flex flex-1 flex-col gap-2.5 p-4 sm:p-5">
        <div className="flex items-center gap-2 text-xs font-medium text-muted">
          <span className="rounded-md bg-sage/80 px-2 py-0.5 font-semibold text-ink">{r.animal}</span>
          <span className="truncate">{r.condition}</span>
        </div>

        <h3 className="font-display text-lg font-bold leading-snug text-ink line-clamp-1">{r.title}</h3>

        <p className="flex items-center gap-1.5 text-sm text-muted">
          <MapPin size={15} className="shrink-0 text-forest" aria-hidden="true" />
          <span className="truncate">{r.location}</span>
        </p>

        <p className="line-clamp-2 text-sm leading-relaxed text-muted">{r.description}</p>

        <div className="mt-auto flex items-center justify-between border-t border-emerald-950/10 pt-3">
          <time className="text-xs font-medium text-muted">{formatDate(r.created_at)}</time>
          <button
            type="button"
            onClick={() => openReport(r.id)}
            className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-lg px-2 text-sm font-semibold text-forest transition-colors hover:bg-sage/60"
          >
            View details
            <ArrowRight size={15} aria-hidden="true" />
          </button>
        </div>

        {own && (
          <div className="grid grid-cols-2 gap-2 pt-1">
            <button
              type="button"
              onClick={() => startEdit(r)}
              className="min-h-[44px] cursor-pointer rounded-xl border border-emerald-950/15 bg-white px-3 text-sm font-semibold text-forest transition-colors hover:bg-sage/50"
            >
              Edit / status
            </button>
            <button
              type="button"
              onClick={() => setModal({type: 'delete-report', report: r})}
              className="min-h-[44px] cursor-pointer rounded-xl border border-red-200 bg-white px-3 text-sm font-semibold text-red-700 transition-colors hover:bg-red-50"
            >
              Delete
            </button>
          </div>
        )}
      </div>
    </article>
  );

  const navItems = [
    {id: 'Home', label: 'Home', icon: Home},
    {id: 'Community', label: 'Community', icon: Compass},
    {id: 'Create Report', label: 'Report', icon: PlusCircle},
    {id: 'My Reports', label: 'My Reports', icon: FolderHeart},
    {id: 'About', label: 'About', icon: Info},
  ];

  const handleNav = (id: string) => {
    if (id === 'Create Report') startCreate();
    else if (id === 'My Reports') openMyReports();
    else go(id);
  };

  return (
    <div className="flex min-h-screen flex-col">
      {/* Sticky Top Header */}
      <header className="sticky top-0 z-30 border-b border-emerald-950/10 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <button
            type="button"
            onClick={() => go('Home')}
            className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 font-display text-xl font-extrabold tracking-tight text-forest sm:text-2xl"
          >
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-forest text-white shadow-sm">
              <PawPrint size={20} aria-hidden="true" />
            </span>
            <span>
              PawSafe<span className="text-emerald-600">.</span>
            </span>
          </button>

          {/* Desktop Navigation */}
          <nav aria-label="Main navigation" className="hidden items-center gap-1 md:flex">
            {navItems.map(item => {
              const active = page === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-current={active ? 'page' : undefined}
                  onClick={() => handleNav(item.id)}
                  className={`min-h-[44px] cursor-pointer rounded-xl px-3.5 text-sm font-semibold transition-colors ${
                    active ? 'bg-sage text-forest' : 'text-muted hover:bg-sage/50 hover:text-ink'
                  }`}
                >
                  {item.id === 'Create Report' ? 'Create Report' : item.id === 'About' ? 'About Us' : item.label}
                </button>
              );
            })}
          </nav>

          {/* Right Actions */}
          <div className="flex items-center gap-2">
            {user ? (
              <>
                <button
                  type="button"
                  aria-label={unreadCount ? `Notifications (${unreadCount} unread)` : 'Notifications'}
                  onClick={() => go('Notifications')}
                  className={`relative grid h-11 w-11 cursor-pointer place-items-center rounded-xl transition-colors ${
                    page === 'Notifications' ? 'bg-sage text-forest' : 'text-forest hover:bg-sage/60'
                  }`}
                >
                  <Bell size={20} aria-hidden="true" />
                  {unreadCount > 0 && (
                    <span className="absolute right-1.5 top-1.5 grid min-h-[18px] min-w-[18px] place-items-center rounded-full bg-orange-600 px-1 text-[11px] font-bold text-white">
                      {unreadCount > 9 ? '9+' : unreadCount}
                    </span>
                  )}
                </button>
                <button
                  type="button"
                  aria-label="Profile"
                  onClick={() => go('Profile')}
                  className={`inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl border px-3 text-sm font-semibold transition-colors ${
                    page === 'Profile'
                      ? 'border-forest/30 bg-sage text-forest'
                      : 'border-emerald-950/10 bg-white text-ink hover:bg-sage/50'
                  }`}
                >
                  <UserCircle size={20} className="text-forest" aria-hidden="true" />
                  <span className="hidden max-w-[110px] truncate sm:inline">
                    {name || user.email?.split('@')[0] || 'Profile'}
                  </span>
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => go('Login')}
                className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl bg-forest px-4 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-forest-dark"
              >
                <LogIn size={16} aria-hidden="true" />
                Sign in
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-28 pt-6 sm:px-6 sm:pt-8 md:pb-16">
        {!configured && (
          <div className="mb-5 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-950">
            Setup required: connect your Supabase project using `.env.local`. See README.
          </div>
        )}

        {/* HOME */}
        {page === 'Home' ? (
          <div className="space-y-10 sm:space-y-14">
            <section className="hero-bg relative overflow-hidden rounded-3xl border border-emerald-950/10 p-6 shadow-sm sm:p-10 lg:p-14">
              <div className="max-w-lg">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/90 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-forest shadow-sm backdrop-blur-sm">
                  <PawPrint size={13} aria-hidden="true" />
                  Davao City Community Network
                </span>
                <h1 className="mt-4 font-display text-3xl font-extrabold leading-[1.1] tracking-tight text-ink sm:text-5xl">
                  Together, we bring paws home.
                </h1>
                <p className="mt-4 max-w-md text-base leading-relaxed text-ink/85">
                  Report stray animals, track lost and found pets, and share helpful sightings with neighbors across
                  your community.
                </p>
                <div className="mt-7 flex flex-col gap-3 sm:flex-row">
                  <button
                    type="button"
                    onClick={() => startCreate()}
                    className="inline-flex min-h-[48px] cursor-pointer items-center justify-center gap-2 rounded-xl bg-forest px-5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-forest-dark"
                  >
                    <Plus size={18} aria-hidden="true" />
                    Report an animal
                  </button>
                  <button
                    type="button"
                    onClick={() => go('Community')}
                    className="inline-flex min-h-[48px] cursor-pointer items-center justify-center gap-2 rounded-xl border border-emerald-950/15 bg-white/95 px-5 text-sm font-semibold text-forest shadow-sm transition-colors hover:bg-white"
                  >
                    Browse all reports
                    <ArrowRight size={16} aria-hidden="true" />
                  </button>
                </div>
              </div>
            </section>

            {/* Quick Actions */}
            <section>
              <div className="mb-5">
                <span className="text-xs font-bold uppercase tracking-wider text-forest">Take action</span>
                <h2 className="mt-1 font-display text-2xl font-bold tracking-tight text-ink">How can we help?</h2>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                {[
                  {
                    kind: 'Stray',
                    title: 'Report a stray animal',
                    desc: 'Share a safe sighting and location with nearby residents.',
                    icon: PawPrint,
                  },
                  {
                    kind: 'Lost',
                    title: 'Report a lost pet',
                    desc: 'Alert the community quickly to help bring your pet home.',
                    icon: Search,
                  },
                  {
                    kind: 'Found',
                    title: 'Report a found pet',
                    desc: 'Post details so a found pet can reunite with its owner.',
                    icon: Heart,
                  },
                ].map(item => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.kind}
                      type="button"
                      onClick={() => startCreate(item.kind)}
                      className="group flex cursor-pointer flex-col items-start gap-3 rounded-2xl border border-emerald-950/10 bg-white p-5 text-left shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-forest/35 hover:shadow-md motion-reduce:transition-none sm:p-6"
                    >
                      <span className="grid h-11 w-11 place-items-center rounded-xl bg-sage text-forest transition-colors group-hover:bg-forest group-hover:text-white">
                        <Icon size={22} aria-hidden="true" />
                      </span>
                      <h3 className="font-display text-lg font-bold text-ink">{item.title}</h3>
                      <p className="text-sm leading-relaxed text-muted">{item.desc}</p>
                      <span className="mt-auto inline-flex items-center gap-1.5 text-sm font-semibold text-forest">
                        Get started
                        <ArrowRight size={15} aria-hidden="true" />
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Public Recent Reports */}
            <section>
              <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider text-forest">Live community feed</span>
                  <h2 className="mt-1 font-display text-2xl font-bold tracking-tight text-ink">Recent reports</h2>
                </div>
                <button
                  type="button"
                  onClick={() => go('Community')}
                  className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-xl px-3 text-sm font-semibold text-forest hover:bg-sage/60"
                >
                  View all
                  <ArrowRight size={16} aria-hidden="true" />
                </button>
              </div>

              {reportsLoading ? (
                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                  {[0, 1, 2].map(n => (
                    <div
                      key={n}
                      className="h-80 animate-pulse rounded-2xl border border-emerald-950/10 bg-white p-4"
                    >
                      <div className="aspect-[16/10] rounded-xl bg-sage/70" />
                      <div className="mt-4 h-4 w-2/3 rounded bg-sage/80" />
                      <div className="mt-2 h-3 w-1/2 rounded bg-sage/60" />
                    </div>
                  ))}
                </div>
              ) : reports.length ? (
                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                  {reports.slice(0, 6).map(r => renderCard(r))}
                </div>
              ) : (
                <div className="rounded-2xl border border-dashed border-emerald-950/15 bg-white p-10 text-center">
                  <p className="text-sm text-muted">No reports posted yet. Be the first to share a sighting.</p>
                </div>
              )}
            </section>
          </div>
        ) : page === 'Community' ? (
          /* PUBLIC COMMUNITY FEED */
          <div className="space-y-5">
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
              <div>
                <h1 className="font-display text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">
                  Community Reports
                </h1>
                <p className="mt-1 text-sm text-muted">
                  Browse all stray, lost, and found reports. Anyone can view; sign in to post or comment.
                </p>
              </div>
              <button
                type="button"
                onClick={() => startCreate()}
                className="hidden min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-xl bg-forest px-4 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-forest-dark sm:inline-flex"
              >
                <Plus size={18} aria-hidden="true" />
                Create report
              </button>
            </div>

            <div className="space-y-2.5 rounded-2xl border border-emerald-950/10 bg-white p-3.5 shadow-sm sm:space-y-3 sm:p-4">
              <div className="grid grid-cols-4 gap-1.5 sm:flex sm:flex-wrap sm:gap-2" role="group" aria-label="Filter by category">
                {['All', 'Stray', 'Lost', 'Found'].map(cat => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategory(cat)}
                    className={`min-h-[40px] cursor-pointer rounded-full px-2 text-center text-xs font-semibold transition-colors sm:px-4 sm:text-sm ${
                      category === cat ? 'bg-forest text-white shadow-sm' : 'bg-sage/60 text-ink hover:bg-sage'
                    }`}
                  >
                    {cat === 'All' ? (
                      <>
                        All<span className="hidden sm:inline"> posts</span>
                      </>
                    ) : (
                      cat
                    )}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 gap-2.5 md:grid-cols-12 md:gap-3">
                <label className="relative block md:col-span-6">
                  <span className="sr-only">Search reports</span>
                  <Search
                    size={18}
                    className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    placeholder="Search title, animal, or barangay..."
                    value={query}
                    onChange={e => setQuery(e.target.value)}
                    className="min-h-[44px] w-full rounded-xl border border-emerald-950/15 bg-cream/60 pl-10 pr-4 text-sm text-ink placeholder:text-muted focus:bg-white"
                  />
                </label>

                <div className="grid grid-cols-2 gap-2.5 md:col-span-6 md:gap-3">
                  <select
                    aria-label="Filter by animal"
                    value={animal}
                    onChange={e => setAnimal(e.target.value)}
                    className="min-h-[44px] w-full rounded-xl border border-emerald-950/15 bg-cream/60 pl-3 pr-8 text-sm font-medium text-ink focus:bg-white"
                  >
                    {['All', 'Dog', 'Cat', 'Other'].map(opt => (
                      <option key={opt} value={opt}>
                        {opt === 'All' ? 'All Animals' : opt}
                      </option>
                    ))}
                  </select>

                  <select
                    aria-label="Filter by status"
                    value={status}
                    onChange={e => setStatus(e.target.value)}
                    className="min-h-[44px] w-full rounded-xl border border-emerald-950/15 bg-cream/60 pl-3 pr-8 text-sm font-medium text-ink focus:bg-white"
                  >
                    {['All', 'Active', 'In Progress', 'Resolved'].map(opt => (
                      <option key={opt} value={opt}>
                        {opt === 'All' ? 'All Statuses' : opt}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-medium text-muted">
                <span>
                  Showing <strong className="text-ink">{filtered.length}</strong> of {reports.length} reports
                </span>
                {hasFilters && (
                  <button
                    type="button"
                    onClick={clearFilters}
                    className="cursor-pointer font-semibold text-forest underline-offset-2 hover:underline"
                  >
                    Clear filters
                  </button>
                )}
              </div>
            </div>

            {reportsLoading ? (
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {[0, 1, 2].map(n => (
                  <div key={n} className="h-80 animate-pulse rounded-2xl border border-emerald-950/10 bg-white p-4">
                    <div className="aspect-[16/10] rounded-xl bg-sage/70" />
                    <div className="mt-4 h-4 w-2/3 rounded bg-sage/80" />
                  </div>
                ))}
              </div>
            ) : filtered.length ? (
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {filtered.map(r => renderCard(r))}
              </div>
            ) : (
              <div className="rounded-2xl border border-dashed border-emerald-950/15 bg-white p-10 text-center">
                <p className="font-medium text-ink">No matching reports found.</p>
                <p className="mt-1 text-sm text-muted">Try adjusting your search keywords or clearing filters.</p>
                {hasFilters && (
                  <button
                    type="button"
                    onClick={clearFilters}
                    className="mt-4 min-h-[44px] cursor-pointer rounded-xl border border-emerald-950/15 px-4 text-sm font-semibold text-forest hover:bg-sage/60"
                  >
                    Reset filters
                  </button>
                )}
              </div>
            )}
          </div>
        ) : page === 'About' ? (
          /* ABOUT US */
          <div className="mx-auto max-w-4xl space-y-8">
            <section className="rounded-3xl border border-emerald-950/10 bg-white p-6 shadow-sm sm:p-10">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-sage px-3 py-1 text-xs font-bold uppercase tracking-wider text-forest">
                <PawPrint size={13} aria-hidden="true" />
                About PawSafe
              </span>
              <h1 className="mt-4 font-display text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">
                One organized community space for every stray, lost, and found pet.
              </h1>
              <p className="mt-4 text-base leading-relaxed text-muted">
                PawSafe solves the problem of scattered animal sightings and missing-pet posts across social media.
                Designed for residents and pet owners in <strong className="text-ink">Davao City</strong>, PawSafe makes
                it easy to report animals, browse community updates, track recovery status, and coordinate help safely.
              </p>
              <div className="mt-6 grid grid-cols-1 gap-2.5 sm:flex sm:flex-wrap sm:gap-3">
                <button
                  type="button"
                  onClick={() => go('Community')}
                  className="inline-flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-forest px-5 text-sm font-semibold text-white hover:bg-forest-dark sm:min-h-[44px] sm:w-auto"
                >
                  Explore reports
                  <ArrowRight size={16} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => startCreate()}
                  className="inline-flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-emerald-950/15 bg-white px-5 text-sm font-semibold text-forest hover:bg-sage/60 sm:min-h-[44px] sm:w-auto"
                >
                  <Plus size={16} aria-hidden="true" />
                  Submit a report
                </button>
              </div>
            </section>

            {/* How It Works */}
            <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              {[
                {
                  step: '01',
                  title: 'Report with clarity',
                  body: 'Post stray, lost, or found sightings with photos, barangay location, and optional AI-assisted descriptions.',
                  icon: Sparkles,
                },
                {
                  step: '02',
                  title: 'Engage & track status',
                  body: 'Neighbors share real-time updates in comments while owners update progress from Active to Resolved.',
                  icon: MessageCircle,
                },
                {
                  step: '03',
                  title: 'Observe safely',
                  body: 'Never approach unfamiliar or injured animals directly. Contact qualified local animal welfare services when needed.',
                  icon: ShieldCheck,
                },
              ].map(card => {
                const Icon = card.icon;
                return (
                  <div
                    key={card.step}
                    className="rounded-2xl border border-emerald-950/10 bg-white p-5 shadow-sm sm:p-6"
                  >
                    <div className="flex items-center justify-between">
                      <span className="grid h-10 w-10 place-items-center rounded-xl bg-sage text-forest">
                        <Icon size={20} aria-hidden="true" />
                      </span>
                      <span className="font-display text-xs font-extrabold tracking-widest text-forest/50">
                        {card.step}
                      </span>
                    </div>
                    <h2 className="mt-4 font-display text-lg font-bold text-ink">{card.title}</h2>
                    <p className="mt-2 text-sm leading-relaxed text-muted">{card.body}</p>
                  </div>
                );
              })}
            </section>

            {/* Safety & Team */}
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              <section className="rounded-3xl border border-emerald-950/10 bg-white p-6 shadow-sm">
                <h2 className="flex items-center gap-2 font-display text-lg font-bold text-ink">
                  <ShieldCheck size={20} className="text-forest" aria-hidden="true" />
                  Community Safety Notice
                </h2>
                <ul className="mt-3 space-y-2.5 text-sm leading-relaxed text-muted">
                  <li>• Reports are community-submitted and not verified by PawSafe.</li>
                  <li>• PawSafe does not dispatch emergency rescue services.</li>
                  <li>• Avoid sharing exact private home addresses; use nearby landmarks or barangays.</li>
                  <li>• Only include contact details you are comfortable sharing with viewers.</li>
                </ul>
              </section>

              <section className="rounded-3xl border border-emerald-950/10 bg-white p-6 shadow-sm">
                <h2 className="flex items-center gap-2 font-display text-lg font-bold text-ink">
                  <Users size={20} className="text-forest" aria-hidden="true" />
                  Project Team
                </h2>
                <p className="mt-2 text-sm text-muted">
                  Developed for <strong className="text-ink">IT 415 — Application Development and Emerging Technologies</strong>{' '}
                  at <strong className="text-ink">Davao del Norte State College</strong> (Institute of Computing, BSIT
                  4-A).
                </p>
                <div className="mt-4 flex flex-wrap gap-2">
                  {['Maria Cristina B. Florida', 'Shairen Jane A. Bunto', 'Apple Grace Asna'].map(member => (
                    <span
                      key={member}
                      className="rounded-full border border-emerald-950/10 bg-cream px-3 py-1.5 text-xs font-semibold text-ink"
                    >
                      {member}
                    </span>
                  ))}
                </div>
              </section>
            </div>
          </div>
        ) : page === 'Report Details' ? (
          /* PUBLIC REPORT DETAILS + COMMENTS */
          detail ? (
            <div className="mx-auto max-w-3xl space-y-6">
              <button
                type="button"
                onClick={() => go('Community')}
                className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl px-2 text-sm font-semibold text-forest hover:bg-sage/60"
              >
                <ArrowLeft size={16} aria-hidden="true" />
                Back to community
              </button>

              <article className="space-y-5 rounded-3xl border border-emerald-950/10 bg-white p-5 shadow-sm sm:p-7">
                <Photo
                  path={detail.photo_path}
                  detail
                  onZoom={url => setModal({type: 'photo-zoom', url, title: detail.title})}
                />

                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`rounded-full border px-3 py-1 text-xs font-semibold ${categoryBadgeClass(
                      detail.category
                    )}`}
                  >
                    {detail.category}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${statusBadgeClass(
                      detail.status
                    )}`}
                  >
                    <span className={`h-1.5 w-1.5 rounded-full ${statusDotClass(detail.status)}`} aria-hidden="true" />
                    {detail.status}
                  </span>
                  <span className="rounded-full bg-sage/80 px-3 py-1 text-xs font-semibold text-ink">
                    {detail.animal}
                  </span>
                  <span className="rounded-full bg-cream px-3 py-1 text-xs font-medium text-muted">
                    {detail.condition}
                  </span>
                </div>

                <div>
                  <h1 className="font-display text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">
                    {detail.title}
                  </h1>
                  <p className="mt-2 flex flex-wrap items-center gap-2 text-sm text-muted">
                    <span className="inline-flex items-center gap-1.5 font-medium text-ink">
                      <MapPin size={16} className="text-forest" aria-hidden="true" />
                      {detail.location}
                    </span>
                    <span aria-hidden="true">·</span>
                    <time>{formatDate(detail.created_at)}</time>
                  </p>
                </div>

                {detail.contact_info && (
                  <div className="rounded-2xl border border-emerald-950/10 bg-cream/80 px-4 py-3 text-sm">
                    <span className="font-semibold text-ink">Contact: </span>
                    {contactHref(detail.contact_info) ? (
                      <a
                        href={contactHref(detail.contact_info)}
                        className="font-semibold text-forest underline underline-offset-2"
                      >
                        {detail.contact_info}
                      </a>
                    ) : (
                      <span className="text-ink">{detail.contact_info}</span>
                    )}
                  </div>
                )}

                <p className="whitespace-pre-wrap break-words text-base leading-relaxed text-ink/90">
                  {detail.description}
                </p>

                {user && detail.owner_id === user.id && (
                  <div className="grid grid-cols-2 gap-2 border-t border-emerald-950/10 pt-4 sm:flex sm:flex-wrap">
                    <button
                      type="button"
                      onClick={() => startEdit(detail)}
                      className="min-h-[44px] cursor-pointer rounded-xl border border-emerald-950/15 bg-white px-4 text-sm font-semibold text-forest hover:bg-sage/60"
                    >
                      Edit / status
                    </button>
                    <button
                      type="button"
                      onClick={() => setModal({type: 'delete-report', report: detail})}
                      className="min-h-[44px] cursor-pointer rounded-xl border border-red-200 bg-white px-4 text-sm font-semibold text-red-700 hover:bg-red-50"
                    >
                      Delete report
                    </button>
                  </div>
                )}
              </article>

              {/* Community Comments */}
              <section className="space-y-5 rounded-3xl border border-emerald-950/10 bg-white p-5 shadow-sm sm:p-7">
                <h2 className="flex items-center gap-2 font-display text-xl font-bold text-ink">
                  <MessageCircle size={20} className="text-forest" aria-hidden="true" />
                  Community updates ({comments.length})
                </h2>

                {comments.length ? (
                  <div className="divide-y divide-emerald-950/10">
                    {comments.map(c => {
                      const isOwner = Boolean(user && c.owner_id === user.id);
                      return (
                        <div key={c.id} className="py-4 first:pt-0">
                          <div className="flex items-start justify-between gap-3">
                            <div>
                              <strong className="text-sm font-bold text-ink">
                                {isOwner ? 'You' : 'Community member'}
                              </strong>
                              <time className="ml-2 text-xs text-muted">{formatDate(c.created_at)}</time>
                            </div>
                            {isOwner && (
                              <div className="relative">
                                <button
                                  type="button"
                                  aria-label="Comment options"
                                  aria-expanded={commentMenu === c.id}
                                  onClick={() => setCommentMenu(commentMenu === c.id ? '' : c.id)}
                                  className="grid h-9 w-9 cursor-pointer place-items-center rounded-lg text-muted hover:bg-sage/70 hover:text-forest"
                                >
                                  <MoreVertical size={18} aria-hidden="true" />
                                </button>
                                {commentMenu === c.id && (
                                  <div className="absolute right-0 top-10 z-20 min-w-[130px] rounded-xl border border-emerald-950/10 bg-white p-1.5 shadow-lg">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setEditingComment(c.id);
                                        setCommentEditText(c.body);
                                        setCommentMenu('');
                                      }}
                                      className="block w-full cursor-pointer rounded-lg px-3 py-2 text-left text-sm font-medium text-ink hover:bg-sage/60"
                                    >
                                      Edit
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setCommentMenu('');
                                        setModal({type: 'delete-comment', comment: c});
                                      }}
                                      className="block w-full cursor-pointer rounded-lg px-3 py-2 text-left text-sm font-medium text-red-700 hover:bg-red-50"
                                    >
                                      Delete
                                    </button>
                                  </div>
                                )}
                              </div>
                            )}
                          </div>

                          {editingComment === c.id ? (
                            <form onSubmit={e => saveCommentEdit(e, c.id)} className="mt-3 space-y-2.5">
                              <textarea
                                required
                                maxLength={1000}
                                rows={3}
                                value={commentEditText}
                                onChange={e => setCommentEditText(e.target.value)}
                                className="w-full rounded-xl border border-emerald-950/20 bg-cream/50 p-3 text-sm text-ink focus:bg-white"
                              />
                              <div className="flex gap-2">
                                <button
                                  type="submit"
                                  disabled={busy}
                                  className="min-h-[40px] cursor-pointer rounded-xl bg-forest px-4 text-sm font-semibold text-white hover:bg-forest-dark disabled:opacity-50"
                                >
                                  Save
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingComment('');
                                    setCommentEditText('');
                                  }}
                                  className="min-h-[40px] cursor-pointer rounded-xl border border-emerald-950/15 px-4 text-sm font-semibold text-muted hover:bg-sage/50"
                                >
                                  Cancel
                                </button>
                              </div>
                            </form>
                          ) : (
                            <p className="mt-1.5 whitespace-pre-wrap break-words text-sm leading-relaxed text-ink/90">
                              {c.body}
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-sm text-muted">No community updates yet.</p>
                )}

                {user ? (
                  <form onSubmit={postComment} className="space-y-3 border-t border-emerald-950/10 pt-4">
                    <label className="block space-y-1.5 text-sm font-semibold text-ink">
                      <span>Share a sighting or update</span>
                      <textarea
                        required
                        maxLength={1000}
                        rows={3}
                        placeholder="Add helpful location or status updates..."
                        value={comment}
                        onChange={e => setComment(e.target.value)}
                        className="w-full rounded-xl border border-emerald-950/20 bg-cream/50 p-3 text-sm font-normal text-ink placeholder:text-muted focus:bg-white"
                      />
                    </label>
                    <button
                      type="submit"
                      disabled={busy}
                      className="min-h-[48px] w-full cursor-pointer rounded-xl bg-forest px-5 text-sm font-semibold text-white transition-colors hover:bg-forest-dark disabled:opacity-50 sm:min-h-[44px] sm:w-auto"
                    >
                      Post comment
                    </button>
                  </form>
                ) : (
                  <div className="flex flex-col items-start justify-between gap-3 rounded-2xl border border-emerald-950/10 bg-cream/80 p-4 sm:flex-row sm:items-center">
                    <p className="text-sm text-muted">Have a sighting or update? Sign in to leave a comment.</p>
                    <button
                      type="button"
                      onClick={() => go('Login')}
                      className="inline-flex min-h-[44px] shrink-0 cursor-pointer items-center gap-2 rounded-xl bg-forest px-4 text-sm font-semibold text-white hover:bg-forest-dark"
                    >
                      <LogIn size={16} aria-hidden="true" />
                      Sign in
                    </button>
                  </div>
                )}
              </section>
            </div>
          ) : (
            <div className="rounded-2xl border border-emerald-950/10 bg-white p-10 text-center">
              <p className="text-sm text-muted">Report unavailable.</p>
              <button
                type="button"
                onClick={() => go('Community')}
                className="mt-4 min-h-[44px] cursor-pointer rounded-xl bg-forest px-4 text-sm font-semibold text-white"
              >
                Back to community
              </button>
            </div>
          )
        ) : page === 'Login' || page === 'Register' ? (
          /* AUTH */
          <section className="mx-auto max-w-md rounded-3xl border border-emerald-950/10 bg-white p-6 shadow-sm sm:p-8">
            <div className="mb-5 grid h-12 w-12 place-items-center rounded-2xl bg-sage text-forest">
              <PawPrint size={26} aria-hidden="true" />
            </div>
            <h1 className="font-display text-2xl font-extrabold text-ink">
              {page === 'Login' ? 'Welcome back' : 'Join PawSafe'}
            </h1>
            <p className="mt-1 text-sm text-muted">Connect with your community to report and protect local animals.</p>

            <form onSubmit={handleAuth} className="mt-6 space-y-4">
              {page === 'Register' && (
                <label className="block space-y-1.5 text-sm font-semibold text-ink">
                  <span>Display name</span>
                  <input
                    required
                    maxLength={60}
                    value={name}
                    onChange={e => setName(e.target.value)}
                    className="min-h-[44px] w-full rounded-xl border border-emerald-950/20 bg-cream/50 px-3.5 text-sm font-normal focus:bg-white"
                  />
                </label>
              )}
              <label className="block space-y-1.5 text-sm font-semibold text-ink">
                <span>Email</span>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  className="min-h-[44px] w-full rounded-xl border border-emerald-950/20 bg-cream/50 px-3.5 text-sm font-normal focus:bg-white"
                />
              </label>
              <label className="block space-y-1.5 text-sm font-semibold text-ink">
                <span>Password</span>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  className="min-h-[44px] w-full rounded-xl border border-emerald-950/20 bg-cream/50 px-3.5 text-sm font-normal focus:bg-white"
                />
              </label>
              <button
                type="submit"
                disabled={busy}
                className="min-h-[48px] w-full cursor-pointer rounded-xl bg-forest text-sm font-semibold text-white transition-colors hover:bg-forest-dark disabled:opacity-50"
              >
                {busy ? 'Please wait…' : page === 'Login' ? 'Sign in' : 'Create account'}
              </button>
            </form>

            <button
              type="button"
              onClick={() => go(page === 'Login' ? 'Register' : 'Login')}
              className="mt-5 block min-h-[44px] w-full cursor-pointer rounded-xl text-center text-sm font-semibold text-forest hover:bg-sage/50"
            >
              {page === 'Login' ? 'New here? Create an account' : 'Already registered? Sign in'}
            </button>
          </section>
        ) : !ready ? (
          <p className="py-12 text-center text-sm text-muted">Loading…</p>
        ) : !user ? (
          <section className="mx-auto max-w-md rounded-2xl border border-emerald-950/10 bg-white p-6 text-center shadow-sm sm:p-8">
            <div className="mx-auto mb-4 grid h-14 w-14 place-items-center rounded-2xl bg-sage text-forest">
              <PawPrint size={28} aria-hidden="true" />
            </div>
            <h1 className="font-display text-2xl font-bold text-ink">Sign in to continue</h1>
            <p className="mt-2 text-sm text-muted">
              Browsing reports is open to everyone. Sign in to submit reports or manage your posts.
            </p>
            <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-center">
              <button
                type="button"
                onClick={() => go('Login')}
                className="inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-xl bg-forest px-5 text-sm font-semibold text-white hover:bg-forest-dark"
              >
                <LogIn size={16} aria-hidden="true" />
                Sign in
              </button>
              <button
                type="button"
                onClick={() => go('Register')}
                className="inline-flex min-h-[44px] cursor-pointer items-center justify-center rounded-xl border border-emerald-950/15 bg-white px-5 text-sm font-semibold text-forest hover:bg-sage/60"
              >
                Create account
              </button>
            </div>
          </section>
        ) : page === 'Create Report' ? (
          /* CREATE / EDIT REPORT */
          <section className="mx-auto max-w-2xl space-y-5">
            <div>
              <h1 className="font-display text-3xl font-extrabold tracking-tight text-ink">
                {editing ? 'Edit report' : 'Create a report'}
              </h1>
              <p className="mt-1 text-sm text-muted">
                Share accurate details. Do not include exact private home addresses.
              </p>
            </div>

            <form
              onSubmit={saveReport}
              className="space-y-5 rounded-3xl border border-emerald-950/10 bg-white p-5 shadow-sm sm:p-7"
            >
              <div className="space-y-2">
                <span className="block text-sm font-semibold text-ink">Report category</span>
                <div className="grid grid-cols-3 gap-2">
                  {['Stray', 'Lost', 'Found'].map(k => (
                    <button
                      type="button"
                      key={k}
                      onClick={() => setForm({...form, category: k})}
                      className={`min-h-[44px] cursor-pointer rounded-xl border text-sm font-semibold transition-colors ${
                        form.category === k
                          ? 'border-forest bg-forest text-white shadow-sm'
                          : 'border-emerald-950/15 bg-white text-forest hover:bg-sage/60'
                      }`}
                    >
                      {k}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <label className="block space-y-1.5 text-sm font-semibold text-ink">
                  <span>Animal type</span>
                  <input
                    required
                    maxLength={50}
                    placeholder="e.g. Dog, Cat, Rabbit"
                    value={form.animal}
                    onChange={e => setForm({...form, animal: e.target.value})}
                    className="min-h-[44px] w-full rounded-xl border border-emerald-950/20 bg-cream/50 px-3.5 text-sm font-normal focus:bg-white"
                  />
                </label>
                <label className="block space-y-1.5 text-sm font-semibold text-ink">
                  <span>Observed condition</span>
                  <input
                    required
                    maxLength={100}
                    placeholder="e.g. Appears healthy, needs assistance"
                    value={form.condition}
                    onChange={e => setForm({...form, condition: e.target.value})}
                    className="min-h-[44px] w-full rounded-xl border border-emerald-950/20 bg-cream/50 px-3.5 text-sm font-normal focus:bg-white"
                  />
                </label>
              </div>

              <label className="block space-y-1.5 text-sm font-semibold text-ink">
                <span>Report title</span>
                <input
                  required
                  maxLength={100}
                  placeholder="e.g. Friendly brown dog near Roxas Avenue"
                  value={form.title}
                  onChange={e => setForm({...form, title: e.target.value})}
                  className="min-h-[44px] w-full rounded-xl border border-emerald-950/20 bg-cream/50 px-3.5 text-sm font-normal focus:bg-white"
                />
              </label>

              <label className="block space-y-1.5 text-sm font-semibold text-ink">
                <span>Last seen location / barangay</span>
                <input
                  required
                  maxLength={150}
                  placeholder="e.g. Brgy. Matina Crossing, Davao City"
                  value={form.location}
                  onChange={e => setForm({...form, location: e.target.value})}
                  className="min-h-[44px] w-full rounded-xl border border-emerald-950/20 bg-cream/50 px-3.5 text-sm font-normal focus:bg-white"
                />
              </label>

              <label className="block space-y-1.5 text-sm font-semibold text-ink">
                <span>Contact info (optional)</span>
                <input
                  type="text"
                  maxLength={254}
                  autoComplete="off"
                  placeholder="Phone number or email"
                  value={form.contact_info}
                  onChange={e => setForm({...form, contact_info: e.target.value})}
                  className="min-h-[44px] w-full rounded-xl border border-emerald-950/20 bg-cream/50 px-3.5 text-sm font-normal focus:bg-white"
                />
                <span className="block text-xs font-normal text-muted">
                  Visible to people viewing this report.
                </span>
              </label>

              <div className="space-y-2">
                <label className="block space-y-1.5 text-sm font-semibold text-ink">
                  <span>Animal photo (optional)</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={e => setFile(e.target.files?.[0] || null)}
                    className="block w-full cursor-pointer rounded-xl border border-emerald-950/20 bg-cream/50 p-2 text-sm font-normal text-ink file:mr-3 file:cursor-pointer file:rounded-lg file:border-0 file:bg-forest file:px-3 file:py-2 file:text-xs file:font-semibold file:text-white"
                  />
                  <span className="block text-xs font-normal text-muted">JPG, PNG or WebP, maximum 5 MB.</span>
                </label>
                {previewUrl && (
                  <img
                    src={previewUrl}
                    alt="Selected animal preview"
                    className="aspect-[16/10] max-h-56 w-full rounded-2xl border border-emerald-950/10 object-cover"
                  />
                )}
              </div>

              <div className="space-y-2">
                <label className="block space-y-1.5 text-sm font-semibold text-ink">
                  <span>Description</span>
                  <textarea
                    required
                    maxLength={2000}
                    rows={5}
                    placeholder="Describe markings, collar, behavior, or helpful context..."
                    value={form.description}
                    onChange={e => setForm({...form, description: e.target.value})}
                    className="w-full rounded-xl border border-emerald-950/20 bg-cream/50 p-3.5 text-sm font-normal focus:bg-white"
                  />
                </label>

                <button
                  type="button"
                  disabled={busy || aiWait > 0 || !form.title.trim()}
                  onClick={handleAssist}
                  className="inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-forest/30 bg-sage/60 px-4 text-sm font-semibold text-forest transition-colors hover:bg-sage disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Sparkles size={17} aria-hidden="true" />
                  {aiWait > 0 ? `AI Assist (${aiWait}s)` : 'AI Assist — generate description'}
                </button>
                <p className="text-xs text-muted">
                  AI drafts from the fields entered above. Review and edit before publishing.
                </p>
              </div>

              {editing && (
                <label className="block space-y-1.5 text-sm font-semibold text-ink">
                  <span>Report status</span>
                  <select
                    value={form.status}
                    onChange={e => setForm({...form, status: e.target.value})}
                    className="min-h-[44px] w-full rounded-xl border border-emerald-950/20 bg-cream/50 px-3.5 text-sm font-normal focus:bg-white"
                  >
                    {['Active', 'In Progress', 'Resolved'].map(k => (
                      <option key={k} value={k}>
                        {k}
                      </option>
                    ))}
                  </select>
                </label>
              )}

              <button
                type="submit"
                disabled={busy}
                className="min-h-[48px] w-full cursor-pointer rounded-xl bg-forest text-sm font-semibold text-white shadow-sm transition-colors hover:bg-forest-dark disabled:opacity-50"
              >
                {busy ? 'Please wait…' : editing ? 'Save changes' : 'Publish report'}
              </button>
            </form>
          </section>
        ) : page === 'My Reports' ? (
          /* MY REPORTS */
          <div className="space-y-6">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <h1 className="font-display text-3xl font-extrabold tracking-tight text-ink">My Reports</h1>
                <p className="mt-1 text-sm text-muted">Manage your reports and update confirmed outcomes.</p>
              </div>
              <button
                type="button"
                onClick={() => startCreate()}
                className="inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-xl bg-forest px-4 text-sm font-semibold text-white shadow-sm hover:bg-forest-dark"
              >
                <Plus size={18} aria-hidden="true" />
                New report
              </button>
            </div>

            {mine.length ? (
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {mine.map(r => renderCard(r, true))}
              </div>
            ) : (
              <div className="rounded-2xl border border-dashed border-emerald-950/15 bg-white p-10 text-center">
                <p className="text-sm text-muted">You have not posted any reports yet.</p>
              </div>
            )}
          </div>
        ) : page === 'Notifications' ? (
          /* NOTIFICATIONS */
          <section className="mx-auto max-w-2xl space-y-5">
            <div>
              <h1 className="font-display text-3xl font-extrabold tracking-tight text-ink">Notifications</h1>
              <p className="mt-1 text-sm text-muted">Updates on your animal reports.</p>
            </div>
            <div className="divide-y divide-emerald-950/10 overflow-hidden rounded-3xl border border-emerald-950/10 bg-white shadow-sm">
              {notices.length ? (
                notices.map(n => (
                  <button
                    key={n.id}
                    type="button"
                    onClick={() =>
                      run(async () => {
                        const {error} = await db.from('notifications').update({read: true}).eq('id', n.id);
                        if (error) throw error;
                        setNotices(old => old.map(x => (x.id === n.id ? {...x, read: true} : x)));
                        openReport(n.report_id);
                      })
                    }
                    className={`flex min-h-[64px] w-full cursor-pointer items-center gap-4 px-5 py-4 text-left transition-colors hover:bg-sage/40 ${
                      !n.read ? 'bg-sage/60' : 'bg-white'
                    }`}
                  >
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white text-forest shadow-sm">
                      <Bell size={18} aria-hidden="true" />
                    </span>
                    <span className="flex-1">
                      <span className="block text-sm font-semibold text-ink">{n.message}</span>
                      <time className="mt-0.5 block text-xs text-muted">{formatDate(n.created_at)}</time>
                    </span>
                    <ArrowRight size={16} className="shrink-0 text-forest" aria-hidden="true" />
                  </button>
                ))
              ) : (
                <p className="p-8 text-center text-sm text-muted">No notifications yet.</p>
              )}
            </div>
          </section>
        ) : (
          /* PROFILE */
          <section className="mx-auto max-w-md space-y-5">
            <h1 className="font-display text-3xl font-extrabold tracking-tight text-ink">My Profile</h1>
            <form
              onSubmit={e => {
                e.preventDefault();
                void run(async () => {
                  const {error} = await db.auth.updateUser({data: {display_name: name}});
                  if (error) throw error;
                  notify('Profile updated.', 'success');
                });
              }}
              className="space-y-4 rounded-3xl border border-emerald-950/10 bg-white p-6 shadow-sm"
            >
              <div className="flex items-center gap-4 border-b border-emerald-950/10 pb-4">
                <div className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-forest font-display text-lg font-extrabold text-white shadow-sm">
                  {(name || user.email || 'P')
                    .trim()
                    .split(/\s+/)
                    .slice(0, 2)
                    .map(part => part[0]?.toUpperCase() || '')
                    .join('')}
                </div>
                <div className="min-w-0">
                  <p className="truncate font-display text-lg font-bold text-ink">{name || 'Resident'}</p>
                  <p className="truncate text-xs text-muted">{user.email || ''}</p>
                </div>
              </div>
              <label className="block space-y-1.5 text-sm font-semibold text-ink">
                <span>Display name</span>
                <input
                  required
                  maxLength={60}
                  value={name}
                  onChange={e => setName(e.target.value)}
                  className="min-h-[44px] w-full rounded-xl border border-emerald-950/20 bg-cream/50 px-3.5 text-sm font-normal focus:bg-white"
                />
              </label>
              <label className="block space-y-1.5 text-sm font-semibold text-ink">
                <span>Email</span>
                <input
                  disabled
                  value={user.email || ''}
                  className="min-h-[44px] w-full rounded-xl border border-emerald-950/10 bg-cream px-3.5 text-sm font-normal text-muted"
                />
              </label>
              <button
                type="submit"
                disabled={busy}
                className="min-h-[48px] w-full cursor-pointer rounded-xl bg-forest text-sm font-semibold text-white transition-colors hover:bg-forest-dark disabled:opacity-50"
              >
                Save profile
              </button>
              <button
                type="button"
                onClick={() => setModal({type: 'sign-out'})}
                className="inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-emerald-950/15 bg-white text-sm font-semibold text-ink transition-colors hover:bg-sage/50"
              >
                <LogOut size={16} aria-hidden="true" />
                Sign out
              </button>
            </form>
          </section>
        )}
      </main>

      {/* Footer */}
      <footer className="hidden border-t border-emerald-950/10 bg-white/70 md:block">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-6 py-5 text-xs text-muted">
          <div className="flex items-center gap-4">
            <span className="inline-flex items-center gap-1.5 font-semibold text-forest">
              <PawPrint size={15} aria-hidden="true" />
              PawSafe · Community-driven animal reporting
            </span>
            <button
              type="button"
              onClick={() => go('About')}
              className="cursor-pointer font-semibold text-forest hover:underline"
            >
              About Us
            </button>
          </div>
          <span>Observe safely. Contact qualified animal welfare services when needed.</span>
        </div>
      </footer>

      {/* Mobile Bottom Navigation Bar (5 thumb-friendly items) */}
      <nav
        aria-label="Mobile navigation"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-emerald-950/10 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md md:hidden"
      >
        <div className="grid grid-cols-5 gap-1 px-1.5 py-1.5">
          {navItems.map(item => {
            const Icon = item.icon;
            const active = page === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-current={active ? 'page' : undefined}
                onClick={() => handleNav(item.id)}
                className={`flex min-h-[52px] cursor-pointer flex-col items-center justify-center gap-1 rounded-xl text-[11px] font-semibold transition-colors ${
                  active ? 'bg-sage text-forest' : 'text-muted hover:text-ink'
                }`}
              >
                <Icon size={19} aria-hidden="true" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Popup Toast Notifications */}
      {toasts.length > 0 && (
        <div
          aria-live="polite"
          className="pointer-events-none fixed inset-x-4 bottom-20 z-50 flex flex-col items-end gap-2 sm:inset-x-auto sm:bottom-6 sm:right-6 sm:w-96"
        >
          {toasts.map(t => (
            <div
              key={t.id}
              role="status"
              className={`animate-toast pointer-events-auto flex w-full items-start gap-3 rounded-2xl border px-4 py-3.5 text-sm font-medium shadow-lg backdrop-blur-md ${
                t.kind === 'success'
                  ? 'border-emerald-200 bg-white/95 text-ink'
                  : t.kind === 'error'
                    ? 'border-red-200 bg-red-50/95 text-red-950'
                    : 'border-amber-200 bg-amber-50/95 text-amber-950'
              }`}
            >
              {t.kind === 'success' ? (
                <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-emerald-600" aria-hidden="true" />
              ) : t.kind === 'error' ? (
                <AlertCircle size={18} className="mt-0.5 shrink-0 text-red-600" aria-hidden="true" />
              ) : (
                <Info size={18} className="mt-0.5 shrink-0 text-amber-700" aria-hidden="true" />
              )}
              <span className="flex-1 leading-snug">{t.text}</span>
              <button
                type="button"
                aria-label="Dismiss notification"
                onClick={() => setToasts(old => old.filter(x => x.id !== t.id))}
                className="grid h-7 w-7 shrink-0 cursor-pointer place-items-center rounded-lg opacity-70 hover:bg-black/5 hover:opacity-100"
              >
                <X size={15} aria-hidden="true" />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Popup Action & Confirmation Modals */}
      {modal && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={e => {
            if (e.target === e.currentTarget) setModal(null);
          }}
          className="fixed inset-0 z-50 grid place-items-center bg-ink/50 p-4 backdrop-blur-sm"
        >
          {modal.type === 'photo-zoom' ? (
            <div className="animate-modal relative max-h-[90vh] w-full max-w-3xl overflow-hidden rounded-3xl bg-white p-3 shadow-2xl">
              <div className="mb-2 flex items-center justify-between gap-3 px-2">
                <h2 className="truncate font-display text-sm font-bold text-ink">{modal.title}</h2>
                <button
                  type="button"
                  aria-label="Close photo preview"
                  onClick={() => setModal(null)}
                  className="grid h-9 w-9 shrink-0 cursor-pointer place-items-center rounded-xl bg-sage/60 text-ink hover:bg-sage"
                >
                  <X size={18} aria-hidden="true" />
                </button>
              </div>
              <img
                src={modal.url}
                alt={modal.title}
                className="max-h-[78vh] w-full rounded-2xl bg-cream object-contain"
              />
            </div>
          ) : modal.type === 'delete-report' ? (
            <div className="animate-modal w-full max-w-md rounded-3xl border border-emerald-950/10 bg-white p-6 shadow-2xl">
              <div className="grid h-12 w-12 place-items-center rounded-2xl bg-red-100 text-red-700">
                <Trash2 size={22} aria-hidden="true" />
              </div>
              <h2 className="mt-4 font-display text-xl font-bold text-ink">Delete this report?</h2>
              <p className="mt-2 text-sm leading-relaxed text-muted">
                <strong className="text-ink">&ldquo;{modal.report.title}&rdquo;</strong> along with its photo and all
                community comments will be permanently removed.
              </p>
              <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={() => setModal(null)}
                  className="min-h-[44px] cursor-pointer rounded-xl border border-emerald-950/15 bg-white px-4 text-sm font-semibold text-ink hover:bg-sage/50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void executeDeleteReport(modal.report)}
                  className="min-h-[44px] cursor-pointer rounded-xl bg-red-600 px-4 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-50"
                >
                  Delete report
                </button>
              </div>
            </div>
          ) : modal.type === 'delete-comment' ? (
            <div className="animate-modal w-full max-w-md rounded-3xl border border-emerald-950/10 bg-white p-6 shadow-2xl">
              <div className="grid h-12 w-12 place-items-center rounded-2xl bg-red-100 text-red-700">
                <AlertTriangle size={22} aria-hidden="true" />
              </div>
              <h2 className="mt-4 font-display text-xl font-bold text-ink">Delete this comment?</h2>
              <p className="mt-2 text-sm leading-relaxed text-muted">
                This community update will be permanently removed and cannot be restored.
              </p>
              <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={() => setModal(null)}
                  className="min-h-[44px] cursor-pointer rounded-xl border border-emerald-950/15 bg-white px-4 text-sm font-semibold text-ink hover:bg-sage/50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void executeDeleteComment(modal.comment)}
                  className="min-h-[44px] cursor-pointer rounded-xl bg-red-600 px-4 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-50"
                >
                  Delete comment
                </button>
              </div>
            </div>
          ) : modal.type === 'sign-out' ? (
            <div className="animate-modal w-full max-w-md rounded-3xl border border-emerald-950/10 bg-white p-6 shadow-2xl">
              <div className="grid h-12 w-12 place-items-center rounded-2xl bg-sage text-forest">
                <LogOut size={22} aria-hidden="true" />
              </div>
              <h2 className="mt-4 font-display text-xl font-bold text-ink">Sign out of PawSafe?</h2>
              <p className="mt-2 text-sm leading-relaxed text-muted">
                You can still browse all community reports while signed out, and sign back in anytime to post updates.
              </p>
              <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={() => setModal(null)}
                  className="min-h-[44px] cursor-pointer rounded-xl border border-emerald-950/15 bg-white px-4 text-sm font-semibold text-ink hover:bg-sage/50"
                >
                  Stay signed in
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void executeSignOut()}
                  className="min-h-[44px] cursor-pointer rounded-xl bg-forest px-4 text-sm font-semibold text-white hover:bg-forest-dark disabled:opacity-50"
                >
                  Sign out
                </button>
              </div>
            </div>
          ) : (
            <div className="animate-modal w-full max-w-md rounded-3xl border border-emerald-950/10 bg-white p-6 shadow-2xl">
              <div className="grid h-12 w-12 place-items-center rounded-2xl bg-sage text-forest">
                <PawPrint size={24} aria-hidden="true" />
              </div>
              <h2 className="mt-4 font-display text-xl font-bold text-ink">Sign in required</h2>
              <p className="mt-2 text-sm leading-relaxed text-muted">{modal.reason}</p>
              <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={() => setModal(null)}
                  className="min-h-[44px] cursor-pointer rounded-xl border border-emerald-950/15 bg-white px-4 text-sm font-semibold text-muted hover:bg-sage/50"
                >
                  Keep browsing
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setModal(null);
                    go('Register');
                  }}
                  className="min-h-[44px] cursor-pointer rounded-xl border border-forest/25 bg-sage/60 px-4 text-sm font-semibold text-forest hover:bg-sage"
                >
                  Create account
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setModal(null);
                    go('Login');
                  }}
                  className="min-h-[44px] cursor-pointer rounded-xl bg-forest px-4 text-sm font-semibold text-white hover:bg-forest-dark"
                >
                  Sign in
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
