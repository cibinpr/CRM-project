import { useEffect, useState } from 'react';
import { apiRequest } from '../api';

export default function AdminUsersView({ currentUser }) {
  const [users, setUsers] = useState([]);
  const [error, setError] = useState('');

  async function loadUsers() {
    const data = await apiRequest('/users');
    setUsers(data);
  }

  useEffect(() => {
    loadUsers().catch((e) => setError(e.message));
  }, []);

  async function updateRole(userId, role) {
    setError('');
    try {
      await apiRequest(`/users/${userId}`, {
        method: 'PATCH',
        body: JSON.stringify({ role }),
      });
      await loadUsers();
    } catch (err) {
      setError(err.message);
    }
  }

  async function toggleActive(u) {
    setError('');
    try {
      await apiRequest(`/users/${u.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ is_active: !u.is_active }),
      });
      await loadUsers();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="space-y-4">
      {error && (
        <div className="p-3 rounded-lg bg-rose-500/15 text-xs text-rose-300">{error}</div>
      )}
      <div className="rounded-xl bg-slate-900 border border-slate-800 overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="text-slate-400 border-b border-slate-800">
              <th className="p-3.5 font-medium">Name</th>
              <th className="p-3.5 font-medium">Email</th>
              <th className="p-3.5 font-medium">Role</th>
              <th className="p-3.5 font-medium">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/70">
            {users.map((u) => (
              <tr key={u.id}>
                <td className="p-3.5 font-medium text-white">{u.full_name}</td>
                <td className="p-3.5 text-slate-300">{u.email}</td>
                <td className="p-3.5">
                  <select
                    disabled={currentUser.role !== 'admin' || u.id === currentUser.id}
                    value={u.role}
                    onChange={(e) => updateRole(u.id, e.target.value)}
                    className="px-2.5 py-1 rounded bg-slate-950 border border-slate-700 text-xs text-white disabled:opacity-60"
                  >
                    <option value="admin">Admin</option>
                    <option value="sales_manager">Sales Manager</option>
                    <option value="sales_rep">Sales Rep</option>
                    <option value="viewer">Viewer</option>
                  </select>
                </td>
                <td className="p-3.5">
                  <button
                    disabled={currentUser.role !== 'admin' || u.id === currentUser.id}
                    onClick={() => toggleActive(u)}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-medium ${
                      u.is_active
                        ? 'bg-emerald-500/15 text-emerald-300'
                        : 'bg-rose-500/15 text-rose-300'
                    } disabled:opacity-60`}
                  >
                    {u.is_active ? 'Active' : 'Inactive'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
