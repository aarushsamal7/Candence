import React, { useEffect, useState } from 'react';
import {
  CalendarPlus,
  Check,
  Copy,
  LogIn,
  LogOut,
  Plus,
  Share2,
  Trash2,
  UserCheck,
  Users,
} from 'lucide-react';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { useAuth } from '../context/AuthContext';
import { useApp } from '../context/AppContext';
import { CategoryId, StudyEvent } from '../types';
import { toDateKey } from '../utils/calendarMath';
import {
  formatFirestoreActionError,
  isValidInviteCodeFormat,
  normalizeClockTime,
  normalizeDateKey,
  normalizeInviteCode,
} from '../utils/firebaseHelpers';

interface GroupMembershipDoc {
  groupId: string;
  groupName: string;
  subjectFocus: string;
  role: 'owner' | 'member';
}

interface StudyGroupDoc {
  id: string;
  name: string;
  description: string;
  subjectFocus: string;
  inviteCode: string;
  isPublic: boolean;
  ownerId: string;
  ownerName: string;
}

interface SharedScheduleDoc {
  id: string;
  groupId: string;
  authorId: string;
  authorName: string;
  title: string;
  category: string;
  date: string;
  startTime: string;
  endTime: string;
  description: string;
  notes: string;
}

interface MemberDoc {
  uid: string;
  displayName: string;
  role: 'owner' | 'member';
}

function makeInviteCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < 8; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

export const CommunityView: React.FC = () => {
  const { user, authReady, signingIn, authError, signInWithGoogle, signOut } = useAuth();
  const { activeWorkspace, upsertEvent, setActiveNav } = useApp();

  const [myGroups, setMyGroups] = useState<GroupMembershipDoc[]>([]);
  const [publicGroups, setPublicGroups] = useState<StudyGroupDoc[]>([]);
  const [selectedGroupId, setSelectedGroupId] = useState<string>('');
  const [activeGroup, setActiveGroup] = useState<StudyGroupDoc | null>(null);
  const [members, setMembers] = useState<MemberDoc[]>([]);
  const [sharedSchedules, setSharedSchedules] = useState<SharedScheduleDoc[]>([]);

  // Create group state
  const [groupName, setGroupName] = useState('');
  const [groupDesc, setGroupDesc] = useState('');
  const [groupSubject, setGroupSubject] = useState('Mathematics');
  const [isPublic, setIsPublic] = useState(true);
  const [inviteInput, setInviteInput] = useState('');
  const [actionError, setActionError] = useState<string | null>(null);
  const [importedId, setImportedId] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);

  // Share schedule form state
  const [shareTitle, setShareTitle] = useState('');
  const [shareCategory, setShareCategory] = useState<CategoryId>('mathematics');
  const [shareDate, setShareDate] = useState(toDateKey(new Date()));
  const [shareStart, setShareStart] = useState('16:00');
  const [shareEnd, setShareEnd] = useState('17:30');
  const [shareNotes, setShareNotes] = useState('');
  const [selectedPersonalEventId, setSelectedPersonalEventId] = useState('');

  const reportFirestoreError = (err: unknown, op: OperationType, path: string, fallback?: string) => {
    try {
      handleFirestoreError(err, op, path);
    } catch (formatted) {
      setActionError(formatFirestoreActionError(formatted, fallback));
    }
  };

  // Load user memberships & discoverable public groups when signed in
  useEffect(() => {
    if (!authReady || !user || !user.emailVerified) {
      setMyGroups([]);
      setPublicGroups([]);
      setSelectedGroupId('');
      return;
    }

    const memPath = `users/${user.uid}/groupMemberships`;
    const unsubMem = onSnapshot(
      collection(db, 'users', user.uid, 'groupMemberships'),
      (snap) => {
        const list = snap.docs.map((d) => d.data() as GroupMembershipDoc);
        setMyGroups(list);
        if (list.length > 0) {
          setSelectedGroupId((prev) => prev || list[0].groupId);
        }
      },
      (err) => reportFirestoreError(err, OperationType.LIST, memPath, 'Unable to load your study groups.')
    );

    const pubQuery = query(collection(db, 'studyGroups'), where('isPublic', '==', true));
    const unsubPub = onSnapshot(
      pubQuery,
      (snap) => {
        setPublicGroups(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<StudyGroupDoc, 'id'>) })));
      },
      (err) => reportFirestoreError(err, OperationType.LIST, 'studyGroups', 'Unable to load public study groups.')
    );

    return () => {
      unsubMem();
      unsubPub();
    };
  }, [authReady, user]);

  // Load selected group details, members, and shared schedules
  useEffect(() => {
    if (!authReady || !user || !user.emailVerified || !selectedGroupId) {
      setActiveGroup(null);
      setMembers([]);
      setSharedSchedules([]);
      return;
    }

    const groupPath = `studyGroups/${selectedGroupId}`;
    const unsubGroup = onSnapshot(
      doc(db, 'studyGroups', selectedGroupId),
      (snap) => {
        if (snap.exists()) {
          setActiveGroup({ id: snap.id, ...(snap.data() as Omit<StudyGroupDoc, 'id'>) });
        } else {
          setActiveGroup(null);
        }
      },
      (err) => reportFirestoreError(err, OperationType.GET, groupPath, 'Unable to load selected study group.')
    );

    const membersPath = `studyGroups/${selectedGroupId}/members`;
    const unsubMembers = onSnapshot(
      collection(db, 'studyGroups', selectedGroupId, 'members'),
      (snap) => {
        setMembers(snap.docs.map((d) => d.data() as MemberDoc));
      },
      (err) => reportFirestoreError(err, OperationType.LIST, membersPath, 'Unable to load group members.')
    );

    const schedPath = `studyGroups/${selectedGroupId}/sharedSchedules`;
    const schedQuery = query(
      collection(db, 'studyGroups', selectedGroupId, 'sharedSchedules'),
      orderBy('date', 'asc')
    );
    const unsubSched = onSnapshot(
      schedQuery,
      (snap) => {
        setSharedSchedules(
          snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<SharedScheduleDoc, 'id'>) }))
        );
      },
      (err) => reportFirestoreError(err, OperationType.LIST, schedPath, 'Unable to load shared schedules.')
    );

    return () => {
      unsubGroup();
      unsubMembers();
      unsubSched();
    };
  }, [authReady, user, selectedGroupId]);

  const handleCreateGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setActionError(null);

    const safeName = groupName.trim().slice(0, 80);
    if (safeName.length < 2) {
      setActionError('Group name must be at least 2 characters.');
      return;
    }

    const groupId = `grp_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const inviteCode = makeInviteCode();
    const displayName = (user.displayName || user.email?.split('@')[0] || 'Student').slice(0, 80);
    const safeDesc = groupDesc.trim().slice(0, 300);
    const safeSubject = groupSubject.trim().slice(0, 40) || 'General';

    try {
      const batch = writeBatch(db);
      batch.set(doc(db, 'studyGroups', groupId), {
        name: safeName,
        description: safeDesc,
        subjectFocus: safeSubject,
        inviteCode,
        isPublic,
        ownerId: user.uid,
        ownerName: displayName,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      batch.set(doc(db, 'studyGroups', groupId, 'members', user.uid), {
        uid: user.uid,
        displayName,
        role: 'owner',
        joinedAt: serverTimestamp(),
      });
      batch.set(doc(db, 'users', user.uid, 'groupMemberships', groupId), {
        groupId,
        groupName: safeName,
        subjectFocus: safeSubject,
        role: 'owner',
        joinedAt: serverTimestamp(),
      });
      batch.set(doc(db, 'groupInvites', inviteCode), {
        groupId,
        groupName: safeName,
        subjectFocus: safeSubject,
        ownerId: user.uid,
        createdAt: serverTimestamp(),
      });
      await batch.commit();
      setGroupName('');
      setGroupDesc('');
      setSelectedGroupId(groupId);
    } catch (err) {
      reportFirestoreError(err, OperationType.CREATE, `studyGroups/${groupId}`, 'Unable to create study group.');
    }
  };

  const joinGroupRecord = async (groupId: string, name: string, subjectFocus: string) => {
    if (!user) return;
    setActionError(null);

    if (myGroups.some((g) => g.groupId === groupId)) {
      setSelectedGroupId(groupId);
      return;
    }

    const displayName = (user.displayName || user.email?.split('@')[0] || 'Student').slice(0, 80);
    const safeName = name.trim().slice(0, 80);
    const safeSubject = subjectFocus.trim().slice(0, 40) || 'General';
    if (safeName.length < 2) {
      setActionError('Group name is invalid.');
      return;
    }

    try {
      const existingMemberSnap = await getDoc(doc(db, 'studyGroups', groupId, 'members', user.uid));
      if (existingMemberSnap.exists()) {
        setSelectedGroupId(groupId);
        return;
      }

      const batch = writeBatch(db);
      batch.set(doc(db, 'studyGroups', groupId, 'members', user.uid), {
        uid: user.uid,
        displayName,
        role: 'member',
        joinedAt: serverTimestamp(),
      });
      batch.set(doc(db, 'users', user.uid, 'groupMemberships', groupId), {
        groupId,
        groupName: safeName,
        subjectFocus: safeSubject,
        role: 'member',
        joinedAt: serverTimestamp(),
      });
      await batch.commit();
      setSelectedGroupId(groupId);
    } catch (err) {
      reportFirestoreError(
        err,
        OperationType.CREATE,
        `studyGroups/${groupId}/members/${user.uid}`,
        'Unable to join study group.'
      );
    }
  };

  const handleJoinByCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setActionError(null);
    const code = normalizeInviteCode(inviteInput);
    if (!isValidInviteCodeFormat(code)) {
      setActionError('Enter a valid 6–12 character alphanumeric invite code.');
      return;
    }
    try {
      const snap = await getDoc(doc(db, 'groupInvites', code));
      if (!snap.exists()) {
        setActionError('No study group matched that invite code.');
        return;
      }
      const inv = snap.data() as { groupId: string; groupName: string; subjectFocus: string };
      await joinGroupRecord(inv.groupId, inv.groupName, inv.subjectFocus);
      setInviteInput('');
    } catch (err) {
      reportFirestoreError(err, OperationType.GET, `groupInvites/${code}`, 'Unable to look up invite code.');
    }
  };

  const handleLeaveGroup = async (groupId: string) => {
    if (!user) return;
    setActionError(null);
    try {
      const batch = writeBatch(db);
      batch.delete(doc(db, 'studyGroups', groupId, 'members', user.uid));
      batch.delete(doc(db, 'users', user.uid, 'groupMemberships', groupId));
      await batch.commit();
      if (selectedGroupId === groupId) {
        setSelectedGroupId('');
      }
    } catch (err) {
      reportFirestoreError(
        err,
        OperationType.DELETE,
        `studyGroups/${groupId}/members/${user.uid}`,
        'Unable to leave study group.'
      );
    }
  };

  const handleShareSchedule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !selectedGroupId) return;
    const safeTitle = shareTitle.trim().slice(0, 120);
    if (!safeTitle) return;
    setActionError(null);
    const scheduleId = `sch_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const authorName = (user.displayName || user.email?.split('@')[0] || 'Student').slice(0, 80);
    const fallbackDate = toDateKey(new Date());

    try {
      const batch = writeBatch(db);
      batch.set(doc(db, 'studyGroups', selectedGroupId, 'sharedSchedules', scheduleId), {
        groupId: selectedGroupId,
        authorId: user.uid,
        authorName,
        title: safeTitle,
        category: (shareCategory || 'other').slice(0, 40),
        date: normalizeDateKey(shareDate, fallbackDate),
        startTime: normalizeClockTime(shareStart, '16:00'),
        endTime: normalizeClockTime(shareEnd, '17:30'),
        description: 'Shared with study group',
        notes: shareNotes.trim().slice(0, 400),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await batch.commit();
      setShareTitle('');
      setShareNotes('');
    } catch (err) {
      reportFirestoreError(
        err,
        OperationType.CREATE,
        `studyGroups/${selectedGroupId}/sharedSchedules/${scheduleId}`,
        'Unable to share study block.'
      );
    }
  };

  const handleShareExistingEvent = async () => {
    const ev = activeWorkspace.events.find((e) => e.id === selectedPersonalEventId);
    if (!ev || !user || !selectedGroupId) return;
    setActionError(null);
    const scheduleId = `sch_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const authorName = (user.displayName || user.email?.split('@')[0] || 'Student').slice(0, 80);
    const fallbackDate = toDateKey(new Date());

    try {
      const batch = writeBatch(db);
      batch.set(doc(db, 'studyGroups', selectedGroupId, 'sharedSchedules', scheduleId), {
        groupId: selectedGroupId,
        authorId: user.uid,
        authorName,
        title: (ev.title.trim() || 'Study Block').slice(0, 120),
        category: (ev.category || 'other').slice(0, 40),
        date: normalizeDateKey(ev.date, fallbackDate),
        startTime: normalizeClockTime(ev.startTime, '09:00'),
        endTime: normalizeClockTime(ev.endTime, '10:00'),
        description: (ev.description || 'Shared calendar block').slice(0, 400),
        notes: (ev.notes || '').slice(0, 400),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await batch.commit();
      setSelectedPersonalEventId('');
    } catch (err) {
      reportFirestoreError(
        err,
        OperationType.CREATE,
        `studyGroups/${selectedGroupId}/sharedSchedules/${scheduleId}`,
        'Unable to publish calendar event.'
      );
    }
  };

  const handleDeleteSharedSchedule = async (scheduleId: string) => {
    if (!selectedGroupId) return;
    setActionError(null);
    try {
      await deleteDoc(doc(db, 'studyGroups', selectedGroupId, 'sharedSchedules', scheduleId));
    } catch (err) {
      reportFirestoreError(
        err,
        OperationType.DELETE,
        `studyGroups/${selectedGroupId}/sharedSchedules/${scheduleId}`,
        'Unable to delete shared session.'
      );
    }
  };

  const handleImportToPersonalCalendar = (s: SharedScheduleDoc) => {
    const validCat = activeWorkspace.categories.some((c) => c.id === s.category)
      ? (s.category as CategoryId)
      : 'other';
    const ev: StudyEvent = {
      id: `grp-ev-${Date.now()}`,
      title: s.title,
      description: `From study group: ${activeGroup?.name ?? 'Community'} · Shared by ${s.authorName}`,
      category: validCat,
      calendarScope: 'academic',
      date: s.date,
      startTime: s.startTime,
      endTime: s.endTime,
      priority: 'medium',
      recurrence: 'none',
      reminderMinutes: 15,
      completed: false,
      location: activeGroup?.name ?? 'Study Group',
      link: '',
      notes: s.notes,
      subtasks: [],
      attachments: [],
      createdAt: new Date().toISOString(),
    };
    upsertEvent(ev);
    setImportedId(s.id);
  };

  if (!authReady) {
    return (
      <div className="glass-panel p-8 text-center text-xs text-[var(--cadence-text-muted)]">
        Checking account session...
      </div>
    );
  }

  if (!user) {
    return (
      <div className="glass-panel p-8 max-w-xl mx-auto text-center space-y-4">
        <div className="w-12 h-12 rounded-2xl bg-[var(--cadence-accent-soft)] text-[var(--cadence-accent)] flex items-center justify-center mx-auto">
          <Users className="w-6 h-6" />
        </div>
        <h2 className="font-display text-xl font-bold">Sign In to Community &amp; Study Groups</h2>
        <p className="text-xs text-[var(--cadence-text-muted)] leading-relaxed">
          Sign in with your Google account to create study groups, invite peers with private invite codes, share timetables, and sync group study sessions directly onto your personal calendar.
        </p>
        {authError && (
          <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-xs text-red-500">
            {authError}
          </div>
        )}
        <button
          type="button"
          onClick={signInWithGoogle}
          disabled={signingIn}
          className="px-5 py-2.5 rounded-lg bg-[var(--cadence-accent)] text-[var(--cadence-accent-fg)] text-xs font-semibold inline-flex items-center gap-2 hover:opacity-90 disabled:opacity-50"
        >
          <LogIn className="w-4 h-4" />
          {signingIn ? 'Signing in...' : 'Sign In with Google'}
        </button>
      </div>
    );
  }

  if (!user.emailVerified) {
    return (
      <div className="glass-panel p-8 max-w-xl mx-auto text-center space-y-4">
        <h2 className="font-display text-lg font-bold">Verify Your Email to Access Study Groups</h2>
        <p className="text-xs text-[var(--cadence-text-muted)] leading-relaxed">
          Community groups require a verified email address on your signed-in account. Please sign in with a verified Google account.
        </p>
        <button
          type="button"
          onClick={signOut}
          className="px-4 py-2 rounded-lg border border-[var(--cadence-border)] text-xs font-medium inline-flex items-center gap-1.5 hover:bg-[var(--cadence-surface-muted)]"
        >
          <LogOut className="w-3.5 h-3.5" /> Sign Out
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Signed-in Account Bar */}
      <section className="glass-panel p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          {user.photoURL ? (
            <img
              src={user.photoURL}
              alt={user.displayName || 'User'}
              referrerPolicy="no-referrer"
              className="w-10 h-10 rounded-full object-cover"
            />
          ) : (
            <div className="w-10 h-10 rounded-full bg-[var(--cadence-accent-soft)] text-[var(--cadence-accent)] flex items-center justify-center font-semibold">
              {(user.displayName || 'S')[0]}
            </div>
          )}
          <div>
            <div className="text-sm font-semibold flex items-center gap-1.5">
              <span>{user.displayName || 'Student'}</span>
              <UserCheck className="w-3.5 h-3.5 text-emerald-500" />
            </div>
            <div className="text-xs text-[var(--cadence-text-muted)]">{user.email}</div>
          </div>
        </div>
        <button
          type="button"
          onClick={signOut}
          className="px-3.5 py-2 rounded-lg border border-[var(--cadence-border)] text-xs font-medium inline-flex items-center gap-1.5 hover:bg-[var(--cadence-surface-muted)]"
        >
          <LogOut className="w-3.5 h-3.5" /> Sign Out
        </button>
      </section>

      {(authError || actionError) && (
        <div className="glass-panel p-3.5 border-red-500/40 text-xs text-red-500">
          {actionError || authError}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left: Create Group, Join by Code, My Groups & Public Directory */}
        <div className="lg:col-span-5 space-y-4">
          <form onSubmit={handleCreateGroup} className="glass-panel p-4 space-y-3 text-xs">
            <h3 className="font-display text-sm font-semibold">Create Study Group</h3>
            <input
              type="text"
              value={groupName}
              onChange={(e) => setGroupName(e.target.value)}
              placeholder="Group name (e.g. Calculus Exam Prep Circle)"
              required
              className="w-full px-3 py-2 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)]"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                value={groupSubject}
                onChange={(e) => setGroupSubject(e.target.value)}
                placeholder="Primary subject"
                className="px-3 py-2 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)]"
              />
              <label className="flex items-center gap-2 px-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isPublic}
                  onChange={(e) => setIsPublic(e.target.checked)}
                />
                Public community group
              </label>
            </div>
            <textarea
              rows={2}
              value={groupDesc}
              onChange={(e) => setGroupDesc(e.target.value)}
              placeholder="Study goals or weekly meeting cadence..."
              className="w-full px-3 py-2 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)]"
            />
            <button
              type="submit"
              className="w-full py-2 rounded-lg bg-[var(--cadence-accent)] text-[var(--cadence-accent-fg)] font-medium inline-flex items-center justify-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" /> Create Group &amp; Generate Invite Code
            </button>
          </form>

          <form onSubmit={handleJoinByCode} className="glass-panel p-4 space-y-2.5 text-xs">
            <h3 className="font-display text-sm font-semibold">Join Group via Invite Code</h3>
            <div className="flex gap-2">
              <input
                type="text"
                value={inviteInput}
                onChange={(e) => setInviteInput(e.target.value.toUpperCase())}
                placeholder="8-character code..."
                className="flex-1 px-3 py-2 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)] font-mono-tabular uppercase"
              />
              <button
                type="submit"
                className="px-3.5 py-2 rounded-lg border border-[var(--cadence-border)] font-medium hover:bg-[var(--cadence-surface-muted)]"
              >
                Join
              </button>
            </div>
          </form>

          <div className="glass-panel p-4 space-y-3">
            <h3 className="font-display text-sm font-semibold">My Study Groups ({myGroups.length})</h3>
            {myGroups.length === 0 ? (
              <p className="text-xs text-[var(--cadence-text-muted)]">
                You have not joined any groups yet. Create one above or join from the community list.
              </p>
            ) : (
              <ul className="space-y-1.5">
                {myGroups.map((g) => (
                  <li key={g.groupId}>
                    <button
                      type="button"
                      onClick={() => setSelectedGroupId(g.groupId)}
                      className={`w-full text-left p-2.5 rounded-lg border text-xs transition-colors ${
                        selectedGroupId === g.groupId
                          ? 'border-[var(--cadence-accent)] bg-[var(--cadence-accent-soft)]'
                          : 'border-[var(--cadence-border)] hover:bg-[var(--cadence-surface-muted)]'
                      }`}
                    >
                      <div className="font-semibold truncate">{g.groupName}</div>
                      <div className="text-[11px] text-[var(--cadence-text-muted)] capitalize">
                        {g.subjectFocus} · {g.role}
                      </div>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="glass-panel p-4 space-y-3">
            <h3 className="font-display text-sm font-semibold">
              Discover Public Groups ({publicGroups.length})
            </h3>
            {publicGroups.length === 0 ? (
              <p className="text-xs text-[var(--cadence-text-muted)]">
                No public community groups created yet.
              </p>
            ) : (
              <ul className="space-y-2">
                {publicGroups.map((pg) => {
                  const joined = myGroups.some((m) => m.groupId === pg.id);
                  return (
                    <li
                      key={pg.id}
                      className="p-2.5 rounded-lg border border-[var(--cadence-border)] bg-[var(--cadence-surface-muted)]/40 flex items-center justify-between gap-2 text-xs"
                    >
                      <div className="min-w-0">
                        <div className="font-semibold truncate">{pg.name}</div>
                        <div className="text-[11px] text-[var(--cadence-text-muted)] truncate">
                          {pg.subjectFocus} · Host: {pg.ownerName}
                        </div>
                      </div>
                      {joined ? (
                        <button
                          type="button"
                          onClick={() => setSelectedGroupId(pg.id)}
                          className="px-2.5 py-1 rounded border border-[var(--cadence-border)] text-[11px] shrink-0"
                        >
                          Open
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => joinGroupRecord(pg.id, pg.name, pg.subjectFocus)}
                          className="px-2.5 py-1 rounded bg-[var(--cadence-accent)] text-[var(--cadence-accent-fg)] text-[11px] shrink-0"
                        >
                          Join
                        </button>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>

        {/* Right: Active Group Workspace & Shared Schedules */}
        <div className="lg:col-span-7 space-y-4">
          {!activeGroup ? (
            <div className="glass-panel p-10 text-center space-y-2">
              <div className="text-sm font-semibold">Select or Create a Study Group</div>
              <p className="text-xs text-[var(--cadence-text-muted)]">
                Group members can publish study sessions here and sync blocks straight onto their Cadence calendar.
              </p>
            </div>
          ) : (
            <>
              <section className="glass-panel p-5 space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="font-display text-lg font-bold">{activeGroup.name}</h2>
                    <div className="text-xs text-[var(--cadence-text-muted)]">
                      {activeGroup.subjectFocus} · {members.length}{' '}
                      {members.length === 1 ? 'member' : 'members'} ·{' '}
                      {activeGroup.isPublic ? 'Public Group' : 'Private Invite-Only'}
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard?.writeText(activeGroup.inviteCode);
                        setCopiedCode(true);
                        window.setTimeout(() => setCopiedCode(false), 1800);
                      }}
                      className="px-3 py-1.5 rounded-lg border border-[var(--cadence-border)] text-xs font-mono-tabular inline-flex items-center gap-1.5 hover:bg-[var(--cadence-surface-muted)]"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      {copiedCode ? 'Copied Code' : `Code: ${activeGroup.inviteCode}`}
                    </button>
                    {activeGroup.ownerId !== user.uid && (
                      <button
                        type="button"
                        onClick={() => handleLeaveGroup(activeGroup.id)}
                        className="px-3 py-1.5 rounded-lg border border-red-500/30 text-xs text-red-500 hover:bg-red-500/10"
                      >
                        Leave Group
                      </button>
                    )}
                  </div>
                </div>
                {activeGroup.description && (
                  <p className="text-xs text-[var(--cadence-text-muted)]">{activeGroup.description}</p>
                )}
                <div className="flex flex-wrap gap-2 pt-1 text-[11px] text-[var(--cadence-text-muted)]">
                  <span>Members: {members.map((m) => m.displayName).join(', ')}</span>
                </div>
              </section>

              {/* Share Schedule Block */}
              <section className="glass-panel p-5 space-y-4 text-xs">
                <h3 className="font-display text-sm font-semibold flex items-center gap-1.5">
                  <Share2 className="w-4 h-4" /> Share Study Schedule Block
                </h3>

                {activeWorkspace.events.length > 0 && (
                  <div className="flex flex-wrap gap-2 pb-3 border-b border-[var(--cadence-border)]">
                    <select
                      aria-label="Choose event from your calendar"
                      value={selectedPersonalEventId}
                      onChange={(e) => setSelectedPersonalEventId(e.target.value)}
                      className="flex-1 min-w-[200px] px-2.5 py-1.5 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)]"
                    >
                      <option value="">Share an existing calendar event...</option>
                      {activeWorkspace.events.map((ev) => (
                        <option key={ev.id} value={ev.id}>
                          {ev.date} · {ev.startTime} · {ev.title}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={handleShareExistingEvent}
                      disabled={!selectedPersonalEventId}
                      className="px-3 py-1.5 rounded-lg border border-[var(--cadence-border)] font-medium disabled:opacity-40"
                    >
                      Publish Event
                    </button>
                  </div>
                )}

                <form onSubmit={handleShareSchedule} className="space-y-2.5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <input
                      type="text"
                      value={shareTitle}
                      onChange={(e) => setShareTitle(e.target.value)}
                      placeholder="Session title (e.g. Group Mock Paper Review)"
                      required
                      className="px-3 py-2 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)]"
                    />
                    <select
                      aria-label="Shared session category"
                      value={shareCategory}
                      onChange={(e) => setShareCategory(e.target.value as CategoryId)}
                      className="px-2.5 py-2 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)]"
                    >
                      {activeWorkspace.categories.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="grid grid-cols-3 gap-2.5">
                    <input
                      type="date"
                      value={shareDate}
                      onChange={(e) => setShareDate(e.target.value)}
                      className="px-2.5 py-2 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)] font-mono-tabular"
                    />
                    <input
                      type="time"
                      value={shareStart}
                      onChange={(e) => setShareStart(e.target.value)}
                      className="px-2.5 py-2 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)] font-mono-tabular"
                    />
                    <input
                      type="time"
                      value={shareEnd}
                      onChange={(e) => setShareEnd(e.target.value)}
                      className="px-2.5 py-2 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)] font-mono-tabular"
                    />
                  </div>
                  <input
                    type="text"
                    value={shareNotes}
                    onChange={(e) => setShareNotes(e.target.value)}
                    placeholder="Agenda or topic notes (optional)"
                    className="w-full px-3 py-2 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)]"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-lg bg-[var(--cadence-accent)] text-[var(--cadence-accent-fg)] font-medium"
                  >
                    Post to Group Schedule
                  </button>
                </form>
              </section>

              {/* Group Shared Schedule Feed */}
              <section className="glass-panel p-5 space-y-3">
                <h3 className="font-display text-sm font-semibold">
                  Shared Group Schedule ({sharedSchedules.length})
                </h3>
                {sharedSchedules.length === 0 ? (
                  <p className="text-xs text-[var(--cadence-text-muted)] py-6 text-center">
                    No sessions shared in this group yet. Post a study block above to coordinate together.
                  </p>
                ) : (
                  <ul className="space-y-2.5">
                    {sharedSchedules.map((s) => {
                      const canDelete =
                        s.authorId === user.uid || activeGroup.ownerId === user.uid;
                      return (
                        <li
                          key={s.id}
                          className="p-3.5 rounded-xl border border-[var(--cadence-border)] bg-[var(--cadence-surface-muted)]/40 flex flex-wrap items-center justify-between gap-3 text-xs"
                        >
                          <div className="min-w-0 space-y-0.5">
                            <div className="font-semibold">{s.title}</div>
                            <div className="font-mono-tabular text-[11px] text-[var(--cadence-text-muted)]">
                              {s.date} · {s.startTime}–{s.endTime} · Shared by {s.authorName}
                            </div>
                            {s.notes && (
                              <div className="text-[11px] text-[var(--cadence-text-muted)]">
                                {s.notes}
                              </div>
                            )}
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            {importedId === s.id ? (
                              <button
                                type="button"
                                onClick={() => setActiveNav('calendar')}
                                className="px-2.5 py-1.5 rounded-lg bg-emerald-600 text-white text-[11px] font-medium inline-flex items-center gap-1"
                              >
                                <Check className="w-3 h-3" /> Added — Calendar
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => handleImportToPersonalCalendar(s)}
                                className="px-2.5 py-1.5 rounded-lg bg-[var(--cadence-accent)] text-[var(--cadence-accent-fg)] text-[11px] font-medium inline-flex items-center gap-1"
                              >
                                <CalendarPlus className="w-3 h-3" /> Add to My Calendar
                              </button>
                            )}
                            {canDelete && (
                              <button
                                type="button"
                                onClick={() => handleDeleteSharedSchedule(s.id)}
                                aria-label={`Delete shared session ${s.title}`}
                                className="p-1.5 rounded text-red-500 hover:bg-red-500/10"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </section>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
