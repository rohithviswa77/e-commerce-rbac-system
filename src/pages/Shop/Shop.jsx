import React, { useEffect, useState } from 'react';
import { db, auth } from '../../firebase/firebaseConfig';
import { collection, getDocs, addDoc, serverTimestamp } from 'firebase/firestore';
import './Shop.css';
import { toast } from 'react-toastify';

const Shop = () => {
  const [products, setProducts] = useState([]);
  const [selectedGender, setSelectedGender] = useState('All');
  const [selectedCategory, setSelectedCategory] = useState('All');
  
  const categoryMap = {
    Men: ['T-Shirt', 'Shirt', 'Pant', 'Jeans', 'Formal Wear'],
    Women: ['Tops', 'Kurtas', 'Saree', 'Pant', 'Skirts'],
    Kids: ['T-Shirt', 'Shorts', 'Frock', 'Shirt', 'Pant', 'Toys']
  };

  useEffect(() => {
    const getProducts = async () => {
      try {
        const data = await getDocs(collection(db, "products"));
        setProducts(data.docs.map(doc => ({ ...doc.data(), id: doc.id })));
      } catch (error) {
        toast.error("Failed to load products.");
        console.error("Error fetching products:", error);
      }
    };
    getProducts();
  }, []);

  const addToCart = async (product, size) => {
    if (!auth.currentUser) {
      toast.error("Please log in to add items to your cart.");
      return;
    }
    try {
      await addDoc(collection(db, "cart"), {
        userId: auth.currentUser.uid,
        userEmail: auth.currentUser.email,
        productId: product.id,
        title: product.title,
        price: product.price,
        imageUrl: product.imageUrl,
        gender: product.gender,
        category: product.category,
        size: size,
        addedAt: serverTimestamp()
      });
      toast.success(`${product.title} added to cart!`);
    } catch (err) {
      toast.error("Failed to add item to cart.");
      console.error("Error adding to cart:", err);
    }
  };

  const filteredProducts = products.filter(p => {
    const genderMatch = selectedGender === 'All' || p.gender === selectedGender;
    const categoryMatch = selectedCategory === 'All' || p.category === selectedCategory;
    return genderMatch && categoryMatch;
  });

  return (
    <div className="shop-page-container">
      <header className="shop-main-header"></header>

      <div className="shop-layout">
        <aside className="shop-sidebar">
          <div className="sidebar-section">
            <h3>Gender</h3>
            <div className="filter-list">
              {['All', 'Men', 'Women', 'Kids'].map(g => (
                <button 
                  key={g}
                  className={selectedGender === g ? 'active' : ''} 
                  onClick={() => { setSelectedGender(g); setSelectedCategory('All'); }}
                >
                  {g === 'Women' ? 'Ladies' : g}
                </button>
              ))}
            </div>
          </div>

          {selectedGender !== 'All' && (
            <div className="sidebar-section">
              <h3>{selectedGender} Categories</h3>
              <div className="filter-list">
                <button 
                  className={selectedCategory === 'All' ? 'active' : ''} 
                  onClick={() => setSelectedCategory('All')}
                >
                  All {selectedGender}
                </button>
                {categoryMap[selectedGender].map(cat => (
                  <button 
                    key={cat} 
                    className={selectedCategory === cat ? 'active' : ''}
                    onClick={() => setSelectedCategory(cat)}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>
          )}
        </aside>

        <main className="product-display">
          <div className="product-grid">
            {filteredProducts.length > 0 ? (
              filteredProducts.map(p => {
                const isNumericalSize = p.category === 'Pant' || p.category === 'Jeans';
                const isToy = p.category === 'Toys';

                return (
                  <div key={p.id} className="product-card">
                    <div className="product-image">
                      <img src={p.imageUrl} alt={p.title} />
                    </div>
                    <div className="product-info">
                      <div className="info-top">
                        <h4>{p.title}</h4>
                        <p className="product-meta">{p.gender} • {p.category}</p>
                        <p className="product-price">₹{p.price}</p>
                      </div>

                      <div className="info-bottom">
                        {/* Hides size label and select if the product is a Toy */}
                        {!isToy && (
                          <>
                            <label className="size-label">Size</label>
                            <div className="product-actions">
                              <select id={`size-${p.id}`} defaultValue={isNumericalSize ? "30" : "M"}>
                                {isNumericalSize ? (
                                  <>
                                    <option value="28">28</option><option value="30">30</option>
                                    <option value="32">32</option><option value="34">34</option>
                                    <option value="36">36</option><option value="38">38</option>
                                  </>
                                ) : (
                                  <>
                                    <option value="XS">XS</option>
                                    <option value="S">S</option><option value="M">M</option>
                                    <option value="L">L</option><option value="XL">XL</option>
                                    <option value="XXL">XXL</option>
                                  </>
                                )}
                              </select>
                            </div>
                          </>
                        )}

                        <div className="product-actions" style={isToy ? {marginTop: 'auto'} : {}}>
                          <button 
                            className="add-to-cart-btn" 
                            onClick={() => {
                              // If it's a toy, we pass "N/A", otherwise we get the selected value
                              const sizeVal = isToy ? "N/A" : document.getElementById(`size-${p.id}`).value;
                              addToCart(p, sizeVal);
                            }}
                          >
                            Add
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="no-products">
                <p>No items found in this category.</p>
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  );
};

export default Shop;