import React, { useEffect, useState } from 'react';
import { db } from '../../firebase/firebaseConfig';
import { collection, getDocs, doc, deleteDoc, query, where } from 'firebase/firestore';
import { toast } from 'react-toastify';
import './CustomerManagement.css';

const CustomerManagement = () => {
  const [customers, setCustomers] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);

  const fetchCustomers = async () => {
    setLoading(true);
    try {
      // Pulls only users with the role "user"
      const q = query(collection(db, "users"), where("role", "==", "user"));
      const querySnapshot = await getDocs(q);
      const customerList = querySnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setCustomers(customerList);
    } catch (error) {
      toast.error("Error fetching customers: " + error.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCustomers();
  }, []);

  const handleDeleteCustomer = async (id, email) => {
    if (window.confirm(`Permanently delete customer ${email}?`)) {
      try {
        await deleteDoc(doc(db, "users", id));
        toast.success("Customer removed.");
        fetchCustomers();
      } catch (error) {
        toast.error("Delete failed: " + error.message);
      }
    }
  };

  const filteredCustomers = customers.filter(c => 
    c.email.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="customer-container">
      <div className="customer-header">
        <h1>Customer Database</h1>
        <div className="search-box">
          <input 
            type="text" 
            placeholder="Search customers..." 
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </div>

      <div className="user-management-section-box">
        <table className="user-table">
          <thead>
            <tr>
              <th>Email</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan="3">Loading...</td></tr>
            ) : filteredCustomers.map(customer => (
              <tr key={customer.id}>
                <td><strong>{customer.email}</strong></td>
                <td>
                   <span className="role-badge-unified">Active Customer</span>
                </td>
                <td className="table-actions">
                  <button 
                    className="delete-btn" 
                    onClick={() => handleDeleteCustomer(customer.id, customer.email)}
                  >
                    Delete Account
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default CustomerManagement;