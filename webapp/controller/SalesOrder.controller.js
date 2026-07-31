sap.ui.define([
  "sap/ui/core/mvc/Controller",
  "sap/m/MessageToast",
  "sap/ui/model/json/JSONModel"
], function (Controller, MessageToast, JSONModel) {
  "use strict";

  return Controller.extend("pepkor.lifestyle.customer.controller.SalesOrder", {
    onInit: function () {
      var oRouter = this.getOwnerComponent().getRouter();
      oRouter.getRoute("SalesOrder").attachPatternMatched(this._onObjectMatched, this);
    },

    _onObjectMatched: function (oEvent) {
      var sCustomerId = oEvent.getParameter("arguments").customerId;
      this._sCustomerId = sCustomerId;

      var oMainModel = this.getOwnerComponent().getModel();
      var aCustomers = oMainModel.getProperty("/customers") || [];
      var oCustomer = aCustomers.find(function (c) { return c.id === sCustomerId; }) || aCustomers[0];

      var oSalesModel = new JSONModel({
        customerId: sCustomerId,
        customerNo: oCustomer ? oCustomer.customerNo : "CUST1001",
        customerName: oCustomer ? oCustomer.customerName : "ABC Trading Ltd.",
        poNumber: "PO-99210-22",
        deliveryDate: "2026-08-01",
        items: [
          { itemNo: "10", material: "MAT-1001 Standard Lifestyle Item", qty: "5", price: "1,200.00 ZAR" },
          { itemNo: "20", material: "MAT-1002 Premium Goods", qty: "2", price: "3,450.00 ZAR" }
        ]
      });

      this.getView().setModel(oSalesModel, "sales");
    },

    onNavBack: function () {
      var oRouter = this.getOwnerComponent().getRouter();
      oRouter.navTo("CustomerSearch");
    },

    onCustomerNumberPress: function () {
      var sCustomerId = this._sCustomerId || "cust1001";
      var oRouter = this.getOwnerComponent().getRouter();
      oRouter.navTo("CustomerDetail", { customerId: sCustomerId });
    },

    onSaveSalesOrder: function () {
      MessageToast.show("Sales Order saved successfully!");
      var oRouter = this.getOwnerComponent().getRouter();
      oRouter.navTo("CustomerSearch");
    }
  });
});
