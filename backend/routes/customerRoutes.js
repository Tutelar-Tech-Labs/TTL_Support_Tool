import express from "express";
import {
  getCustomers, 
  createCustomer, 
  updateCustomer, 
  deleteCustomer,
  getCustomerDashboardInfo,
  getCustomerDetails,
  updateCustomerBasicInfo,
  createCustomerLocation,
  updateCustomerLocation,
  deleteCustomerLocation,
  syncCustomerContacts,
  createCustomerTechnology,
  updateCustomerTechnology,
  deleteCustomerTechnology,
  createCustomerSupportContract,
  updateCustomerSupportContract,
  deleteCustomerSupportContract,
  createCustomerMom,
  updateCustomerMom,
  deleteCustomerMom,
  createCustomerActionItem,
  updateCustomerActionItem,
  deleteCustomerActionItem,
  createCustomerTimeline,
  deleteCustomerTimeline,
  createCustomerAsset,
  updateCustomerAsset,
  deleteCustomerAsset,
  deleteMultipleCustomerAssets,
  importCustomerAssetsFromExcel,
  confirmCustomerAssetImport,
  createCustomerOemContact,
  updateCustomerOemContact,
  deleteCustomerOemContact,
  downloadExcelTemplate,
  exportCustomerAssets
} from "../controllers/customerController.js";
import { verifyToken } from "../middlewares/authMiddleware.js";

const router = express.Router();

// All customer routes are for admins
router.use(verifyToken);

router.get("/dashboard", getCustomerDashboardInfo);
router.get("/assets/template", downloadExcelTemplate);
router.get("/", getCustomers);
router.post("/", createCustomer);
router.put("/:id", updateCustomer);
router.delete("/:id", deleteCustomer);

router.get("/:id/details", getCustomerDetails);
router.put("/:id/basic", updateCustomerBasicInfo);

// Locations
router.post("/:id/locations", createCustomerLocation);
router.put("/:id/locations/:locId", updateCustomerLocation);
router.delete("/:id/locations/:locId", deleteCustomerLocation);

// Contacts Sync
router.post("/:id/contacts", syncCustomerContacts);

// Technologies
router.post("/:id/technologies", createCustomerTechnology);
router.put("/:id/technologies/:techId", updateCustomerTechnology);
router.delete("/:id/technologies/:techId", deleteCustomerTechnology);

// Support Contracts
router.post("/:id/support", createCustomerSupportContract);
router.put("/:id/support/:contractId", updateCustomerSupportContract);
router.delete("/:id/support/:contractId", deleteCustomerSupportContract);

// MOMs
router.post("/:id/moms", createCustomerMom);
router.put("/:id/moms/:momId", updateCustomerMom);
router.delete("/:id/moms/:momId", deleteCustomerMom);

// Action Items
router.post("/:id/action-items", createCustomerActionItem);
router.put("/:id/action-items/:itemId", updateCustomerActionItem);
router.delete("/:id/action-items/:itemId", deleteCustomerActionItem);

// Timeline
router.post("/:id/timeline", createCustomerTimeline);
router.delete("/:id/timeline/:timeId", deleteCustomerTimeline);

// Assets
// NOTE: import-excel routes MUST come before /:id/assets to avoid Express route conflicts
// uploadExcel multer is called inside the controller as a Promise (multer v2 compatibility)
router.post("/:id/assets/import-excel", importCustomerAssetsFromExcel);
router.post("/:id/assets/import-excel/confirm", confirmCustomerAssetImport);
router.get("/:id/assets/export", exportCustomerAssets);
router.post("/:id/assets", createCustomerAsset);
router.put("/:id/assets/:assetId", updateCustomerAsset);
router.post("/:id/assets/delete-batch", deleteMultipleCustomerAssets);
router.delete("/:id/assets/:assetId", deleteCustomerAsset);

// OEM Contacts
router.post("/:id/oem-contacts", createCustomerOemContact);
router.put("/:id/oem-contacts/:contactId", updateCustomerOemContact);
router.delete("/:id/oem-contacts/:contactId", deleteCustomerOemContact);

export default router;
