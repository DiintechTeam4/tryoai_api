import Wishlist from '../models/wishlist.model.js';

export const toggleWishlist = async (req, res) => {
  try {
    const { productId } = req.body;
    let wishlist = await Wishlist.findOne({ userId: req.user.id, clientId: req.clientId });

    if (!wishlist) {
      wishlist = new Wishlist({
        userId: req.user.id,
        clientId: req.clientId,
        products: [productId]
      });
      await wishlist.save();
      return res.json({ success: true, message: 'Added to wishlist', isAdded: true });
    }

    const index = wishlist.products.indexOf(productId);
    if (index > -1) {
      wishlist.products.splice(index, 1);
      await wishlist.save();
      return res.json({ success: true, message: 'Removed from wishlist', isAdded: false });
    } else {
      wishlist.products.push(productId);
      await wishlist.save();
      return res.json({ success: true, message: 'Added to wishlist', isAdded: true });
    }
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

export const getWishlist = async (req, res) => {
  try {
    const wishlist = await Wishlist.findOne({ userId: req.user.id, clientId: req.clientId })
      .populate('products');
    res.json({ success: true, data: wishlist ? wishlist.products : [] });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
