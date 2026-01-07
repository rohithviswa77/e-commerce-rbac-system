import React, { useEffect, useState } from 'react';
import { db, firebaseConfig } from '../../firebase/firebaseConfig'; 
import { collection, getDocs, doc, updateDoc, setDoc, deleteDoc, serverTimestamp, query, where } from 'firebase/firestore';
import { initializeApp, deleteApp } from 'firebase/app';
import { getAuth, createUserWithEmailAndPassword, signOut } from 'firebase/auth';
import { useAuth } from '../../context/AuthContext'; 
import { toast } from 'react-toastify';
import './SuperAdminDashboard.css';

const SuperAdminDashboard = () => {
  const { canPerform } = useAuth(); 
  const [activeTab, setActiveTab] = useState('access'); 
  const [users, setUsers] = useState([]);
  const [roles, setRoles] = useState([]); 
  const [editingRole, setEditingRole] = useState(null); 
  const [searchTerm, setSearchTerm] = useState('');
  const [buttonSecurity, setButtonSecurity] = useState({});

  const [roleData, setRoleData] = useState({ name: '', permissions: [] });
  const [newStaff, setNewStaff] = useState({ email: '', password: '', role: '' });

  const systemGroups = [
    { 
      name: 'Create Role Template', 
      buttons: [{ id: 'create_role_table_save_template', label: 'Save Template' }] 
    },
    { 
      name: 'Role Access Templates', 
      buttons: [
        { id: 'role_template_table_edit', label: 'Edit' },
        { id: 'role_template_table_sync_all', label: 'Sync All' },
        { id: 'role_template_table_delete', label: 'Delete' }
      ] 
    },
    { 
      name: 'Staff Management', 
      buttons: [
        { id: 'staff_mgmt_create_id', label: 'Create Staff ID' }, 
        { id: 'staff_mgmt_remove', label: 'Remove Staff' } 
      ] 
    }
  ];

  const [selectedButtons, setSelectedButtons] = useState({
    'Create Role Template': 'create_role_table_save_template',
    'Role Access Templates': 'role_template_table_edit',
    'Staff Management': 'staff_mgmt_create_id'
  });

  const appPages = [
    { label: 'Shop', path: '/shop' },
    { label: 'My Orders', path: '/orders' },
    { label: 'Admin (Inventory)', path: '/admin' },
    { label: 'Customer Database', path: '/customers' },
    { label: 'Cart', path: '/cart' },
    { label: 'System', path: '/system' }
  ];

  const fetchData = async () => {
    try {
      const userSnap = await getDocs(collection(db, "users"));
      setUsers(userSnap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      
      const roleSnap = await getDocs(collection(db, "roles"));
      setRoles(roleSnap.docs.map(doc => ({ id: doc.id, ...doc.data() })));

      const btnSnap = await getDocs(collection(db, "button_security"));
      const btnData = {};
      btnSnap.forEach(doc => { btnData[doc.id] = doc.data(); });
      setButtonSecurity(btnData);
    } catch (error) {
      toast.error("Error fetching data: " + error.message);
    }
  };

  useEffect(() => { fetchData(); }, []);

  // --- ROLE MANAGEMENT HANDLERS ---
  
  const handleSaveRole = async () => {
    if (!roleData.name || roleData.permissions.length === 0) return toast.error("Role Name and Permissions required");
    const roleId = roleData.name.toLowerCase().replace(/\s+/g, '_');
    const toastId = toast.loading("Saving role template...");
    try {
      await setDoc(doc(db, "roles", roleId), {
        displayName: roleData.name,
        permissions: roleData.permissions,
        updatedAt: serverTimestamp()
      }, { merge: true });
      setEditingRole(null); setRoleData({ name: '', permissions: [] });
      fetchData();
      toast.update(toastId, { render: "Role Saved!", type: "success", isLoading: false, autoClose: 3000 });
    } catch (err) { toast.update(toastId, { render: "Error: " + err.message, type: "error", isLoading: false }); }
  };

  const handleGlobalSync = async (roleId) => {
    const template = roles.find(r => r.id === roleId);
    if (!template) return toast.error("Template not found");
    const toastId = toast.loading(`Syncing all ${template.displayName} users...`);
    try {
      const userQuery = query(collection(db, "users"), where("role", "==", roleId));
      const qSnap = await getDocs(userQuery);
      const updates = qSnap.docs.map(d => updateDoc(doc(db, "users", d.id), { permissions: template.permissions }));
      await Promise.all(updates);
      toast.update(toastId, { render: `Synced ${updates.length} users!`, type: "success", isLoading: false, autoClose: 3000 });
      fetchData();
    } catch (err) { toast.update(toastId, { render: "Sync failed: " + err.message, type: "error", isLoading: false }); }
  };

  const handleDeleteRole = async (roleId) => {
    if (window.confirm("Delete this template? Users will keep current access but lose sync capability.")) {
      try { await deleteDoc(doc(db, "roles", roleId)); toast.success("Role Deleted"); fetchData(); } 
      catch (err) { toast.error("Delete failed"); }
    }
  };

  // --- BUTTON SECURITY HANDLERS ---

  const handleButtonRoleUpdate = async (buttonId, buttonLabel, roleId, isAllowed) => {
    try {
      const btnRef = doc(db, "button_security", buttonId);
      const currentAllowed = buttonSecurity[buttonId]?.authorizedRoles || [];
      const updatedRoles = isAllowed ? [...currentAllowed, roleId] : currentAllowed.filter(r => r !== roleId);
      await setDoc(btnRef, { 
        buttonLabel, authorizedRoles: updatedRoles,
        status: updatedRoles.length > 0 ? 'UNBLOCKED' : (buttonSecurity[buttonId]?.status || 'BLOCK')
      }, { merge: true });
      fetchData();
    } catch (err) { toast.error("Update failed: " + err.message); }
  };

  const handleBlockAction = async (buttonId, buttonLabel, status) => {
    try {
      const btnRef = doc(db, "button_security", buttonId);
      await setDoc(btnRef, { status: status, buttonLabel: buttonLabel }, { merge: true });
      toast.success(`${buttonLabel} is now ${status}`);
      fetchData();
    } catch (err) { toast.error("Failed to change status"); }
  };

  const handleCreateStaff = async () => {
    if (!newStaff.email || !newStaff.password || !newStaff.role) return toast.error("Please fill all fields");
    const selectedTemplate = roles.find(r => r.id === newStaff.role.toLowerCase());
    const assignedPermissions = selectedTemplate ? selectedTemplate.permissions : [];
    const toastId = toast.loading("Creating staff account...");
    try {
      const secondaryApp = initializeApp(firebaseConfig, "SecondaryApp");
      const secondaryAuth = getAuth(secondaryApp);
      const userCredential = await createUserWithEmailAndPassword(secondaryAuth, newStaff.email, newStaff.password);
      await setDoc(doc(db, "users", userCredential.user.uid), {
        email: newStaff.email, role: newStaff.role.toLowerCase(), permissions: assignedPermissions,
        uid: userCredential.user.uid, createdAt: serverTimestamp()
      });
      await signOut(secondaryAuth); await deleteApp(secondaryApp);
      toast.update(toastId, { render: "Staff ID created!", type: "success", isLoading: false, autoClose: 3000 });
      setNewStaff({ email: '', password: '', role: '' }); fetchData();
    } catch (err) { toast.update(toastId, { render: `Error: ${err.message}`, type: "error", isLoading: false }); }
  };

  const handleDeleteStaff = async (userId, userEmail) => {
    if (window.confirm(`Remove staff access for ${userEmail}?`)) {
      try { await deleteDoc(doc(db, "users", userId)); toast.success("Staff record deleted."); fetchData(); } 
      catch (err) { toast.error("Delete failed: " + err.message); }
    }
  };

  const startEditing = (role) => {
    setEditingRole(role.id);
    setRoleData({ name: role.displayName, permissions: role.permissions || [] });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const filteredStaff = users.filter(u => 
    u.role !== 'superadmin' && u.role !== 'user' && u.email.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="super-admin-container">
      <h1>System Control Center</h1>
      <div className="system-tabs">
        <button className={activeTab === 'access' ? 'tab-btn active' : 'tab-btn'} onClick={() => setActiveTab('access')}>Access Management</button>
        <button className={activeTab === 'buttons' ? 'tab-btn active' : 'tab-btn'} onClick={() => setActiveTab('buttons')}>Button Access Control</button>
      </div>
      <hr className="system-divider" />

      {activeTab === 'access' && (
        <>
          <div className="user-management-section-box">
            <h3>{editingRole ? "Edit Role Template" : "Create Role Template (Navbar Access)"}</h3>
            <div className="role-creator-form">
              <input type="text" placeholder="Role Name" className="admin-search-bar" value={roleData.name} disabled={editingRole} onChange={(e) => setRoleData({...roleData, name: e.target.value})} />
              <div className="permission-grid">
                {appPages.map(page => (
                  <label key={page.path} className="checkbox-pill">
                    <input type="checkbox" checked={roleData.permissions.includes(page.path)} onChange={(e) => {
                        const updated = e.target.checked ? [...roleData.permissions, page.path] : roleData.permissions.filter(p => p !== page.path);
                        setRoleData({...roleData, permissions: updated});
                    }} /> {page.label}
                  </label>
                ))}
              </div>
              <div className="form-actions">
                <button 
                   className="add-to-cart-btn" 
                   onClick={handleSaveRole} 
                   disabled={!canPerform('create_role_table_save_template', buttonSecurity)}
                >
                  {canPerform('create_role_table_save_template', buttonSecurity) ? (editingRole ? "UPDATE TEMPLATE" : "SAVE TEMPLATE") : "LOCKED"}
                </button>
                {editingRole && <button className="delete-btn" onClick={() => {setEditingRole(null); setRoleData({name: '', permissions: []})}}>CANCEL</button>}
              </div>
            </div>
          </div>

          <div className="user-management-section-box">
            <h3>Role Access Templates</h3>
            <table className="user-table">
              <thead><tr><th>Role Name</th><th>Access</th><th>Actions</th></tr></thead>
              <tbody>
                {roles.map(r => (
                  <tr key={r.id}>
                    <td><strong>{r.displayName}</strong></td>
                    <td>{r.permissions?.length || 0} Pages</td>
                    <td className="table-actions">
                      <button className="edit-btn" disabled={!canPerform('role_template_table_edit', buttonSecurity)} onClick={() => startEditing(r)}>
                        {canPerform('role_template_table_edit', buttonSecurity) ? "EDIT" : "LOCKED"}
                      </button>
                      <button className="sync-btn" disabled={!canPerform('role_template_table_sync_all', buttonSecurity)} onClick={() => handleGlobalSync(r.id)}>
                        {canPerform('role_template_table_sync_all', buttonSecurity) ? "SYNC ALL" : "LOCKED"}
                      </button>
                      <button className="delete-btn" disabled={!canPerform('role_template_table_delete', buttonSecurity)} onClick={() => handleDeleteRole(r.id)}>
                        {canPerform('role_template_table_delete', buttonSecurity) ? "DELETE" : "LOCKED"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="user-management-section-box">
            <h3>Create Staff with Direct Permissions</h3>
            <div className="account-creator-form">
              <input type="email" placeholder="Staff Email" value={newStaff.email} onChange={(e) => setNewStaff({...newStaff, email: e.target.value})} />
              <input type="password" placeholder="Set Password" value={newStaff.password} onChange={(e) => setNewStaff({...newStaff, password: e.target.value})} />
              <select value={newStaff.role} onChange={(e) => setNewStaff({...newStaff, role: e.target.value})}>
                <option value="">Choose Role Template</option>
                {roles.map(r => <option key={r.id} value={r.id}>{r.displayName}</option>)}
              </select>
              <button className="add-to-cart-btn" onClick={handleCreateStaff} disabled={!canPerform('staff_mgmt_create_id', buttonSecurity)}>
                {canPerform('staff_mgmt_create_id', buttonSecurity) ? "CREATE STAFF ID" : "LOCKED"}
              </button>
            </div>
          </div>

          <div className="user-management-section-box">
            <h3>Current System Staff</h3>
            <table className="user-table">
              <thead><tr><th>Email</th><th>Role</th><th>Permissions</th><th>Actions</th></tr></thead>
              <tbody>
                {filteredStaff.map(u => (
                  <tr key={u.id}>
                    <td>{u.email}</td>
                    <td><span className="role-badge-unified">{u.role}</span></td>
                    <td><small>{u.permissions?.length} Pages</small></td>
                    <td className="table-actions">
                      <button className="delete-btn" onClick={() => handleDeleteStaff(u.id, u.email)} disabled={!canPerform('staff_mgmt_remove', buttonSecurity)}>
                        {canPerform('staff_mgmt_remove', buttonSecurity) ? "REMOVE" : "LOCKED"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {activeTab === 'buttons' && (
        <div className="user-management-section-box">
          <h3>Unified Button Access Control</h3>
          <table className="user-table">
            <thead><tr><th>TABLE / SECTION NAME</th><th>SELECT SYSTEM BUTTON</th><th>AUTHORIZED ROLES</th><th>STATUS ACTIONS</th></tr></thead>
            <tbody>
              {systemGroups.map((group) => {
                const activeBtnId = selectedButtons[group.name];
                const activeBtnLabel = group.buttons.find(b => b.id === activeBtnId)?.label;
                const currentStatus = buttonSecurity[activeBtnId]?.status;
                return (
                  <tr key={group.name}>
                    <td><strong>{group.name}</strong></td>
                    <td>
                      <select className="role-select-small" value={activeBtnId} onChange={(e) => setSelectedButtons({...selectedButtons, [group.name]: e.target.value})}>
                        {group.buttons.map(btn => (<option key={btn.id} value={btn.id}>{btn.label}</option>))}
                      </select>
                    </td>
                    <td>
                      <div className="role-pills-grid">
                        {roles.filter(r => r.id !== 'user').map(roleItem => (
                          <label key={roleItem.id} className="checkbox-pill">
                            <input type="checkbox" checked={buttonSecurity[activeBtnId]?.authorizedRoles?.includes(roleItem.id)} onChange={(e) => handleButtonRoleUpdate(activeBtnId, activeBtnLabel, roleItem.id, e.target.checked)} /> {roleItem.displayName}
                          </label>
                        ))}
                      </div>
                    </td>
                    <td className="table-actions">
                      <button className="sync-btn" style={{ backgroundColor: currentStatus === 'UNBLOCKED' ? '#2E7D32' : '', color: currentStatus === 'UNBLOCKED' ? '#fff' : '' }} onClick={() => handleBlockAction(activeBtnId, activeBtnLabel, 'UNBLOCKED')}>UNBLOCK</button>
                      <button className="delete-btn" style={{ backgroundColor: currentStatus === 'BLOCK' ? '#C62828' : '', color: currentStatus === 'BLOCK' ? '#fff' : '' }} onClick={() => handleBlockAction(activeBtnId, activeBtnLabel, 'BLOCK')}>BLOCK</button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default SuperAdminDashboard;