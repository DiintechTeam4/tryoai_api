import "dotenv/config";
import express from "express";
import cors from "cors";
import connectDB from "./src/config/db.js";
import superadminRoutes from "./src/routes/superadmin.routes.js";
import adminRoutes from "./src/routes/admin.routes.js";
import clientRoutes from "./src/routes/client.routes.js";
import clientTabsRoutes from "./src/routes/clientTabs.routes.js";
import uploadRoutes from "./src/routes/upload.routes.js";
import userRoutes from "./src/routes/user.routes.js";
import storeSettingsRoutes from "./src/routes/storeSettings.routes.js";
import storeRoutes from "./src/routes/store.routes.js";
import fashionModelRoutes from "./src/routes/fashionModel.routes.js";
import addressRoutes from "./src/routes/address.routes.js";
import orderRoutes from "./src/routes/order.routes.js";
import wishlistRoutes from "./src/routes/wishlist.routes.js";
import walletRoutes from "./src/routes/wallet.routes.js";
import generationRoutes from "./src/routes/generation.routes.js";
import userImageRoutes from "./src/routes/userImage.routes.js";
import cancellationReasonRoutes from "./src/routes/cancellationReason.routes.js";
import lightxApiKeyRoutes from "./src/routes/lightxApiKey.routes.js";

const app = express();

app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true }));

app.use(
  cors({
    origin: process.env.CLIENT_URL || "http://localhost:3000",
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
    credentials: true,
  }),
);

app.get("/", (req, res) => res.json({ message: "TryoAI API is running" }));

import clientMiddleware from "./src/middlewares/client.middleware.js";

app.use("/api/superadmin", superadminRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/client", clientRoutes);
app.use("/api/clienttabs", clientTabsRoutes);
app.use("/api/storesettings", storeSettingsRoutes);
app.use("/api/store", storeRoutes);
app.use("/api/models", fashionModelRoutes);
app.use("/api/generation", generationRoutes);
app.use("/upload", uploadRoutes);

import { deleteUserById } from "./src/controllers/user.controller.js";
app.delete("/api/user/:id", deleteUserById);

app.use("/api/clients/:clientId/user", clientMiddleware, userRoutes);
app.use("/api/clients/:clientId/address", clientMiddleware, addressRoutes);
app.use("/api/clients/:clientId/orders", clientMiddleware, orderRoutes);
app.use("/api/clients/:clientId/wishlist", clientMiddleware, wishlistRoutes);
app.use("/api/clients/:clientId/wallet-mgmt", clientMiddleware, walletRoutes);
app.use("/api/clients/:clientId/generation", clientMiddleware, generationRoutes);
app.use("/api/clients/:clientId/user-images", clientMiddleware, userImageRoutes);
app.use("/api/clients/:clientId/cancellation-reasons", clientMiddleware, cancellationReasonRoutes);
app.use("/api/clients/:clientId/lightx-api-keys", clientMiddleware, lightxApiKeyRoutes);

const PORT = process.env.PORT || 8089;

connectDB().then(() => {
  app.listen(PORT, () =>
    console.log(`Server running at http://localhost:${PORT}`),
  );
});

export default app;
