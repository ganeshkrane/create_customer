sap.ui.define([
  "sap/ui/core/mvc/Controller",
  "sap/ui/model/json/JSONModel",
  "sap/m/MessageToast",
  "sap/ui/model/Filter",
  "sap/ui/model/FilterOperator",
  "sap/ui/export/Spreadsheet"
], function (Controller, JSONModel, MessageToast, Filter, FilterOperator, Spreadsheet) {
  "use strict";

  return Controller.extend("pepkor.lifestyle.customer.controller.CustomerSearch", {
    onInit: function () {
      var oRouter = this.getOwnerComponent().getRouter();
      oRouter.getRoute("CustomerSearch").attachPatternMatched(this._onObjectMatched, this);
    },

    _onObjectMatched: function () {
      // Re-apply filters or refresh model if needed
    },

    onSearch: function () {
      var oModel = this.getView().getModel();
      var oCriteria = oModel.getProperty("/searchCriteria") || {};

      var aFilters = [];

      if (oCriteria.customerNo && oCriteria.customerNo.trim()) {
        aFilters.push(new Filter("customerNo", FilterOperator.Contains, oCriteria.customerNo.trim()));
      }
      if (oCriteria.idNumber && oCriteria.idNumber.trim()) {
        aFilters.push(new Filter("idNumber", FilterOperator.Contains, oCriteria.idNumber.trim()));
      }
      if (oCriteria.accountNo && oCriteria.accountNo.trim()) {
        aFilters.push(new Filter("accountNo", FilterOperator.Contains, oCriteria.accountNo.trim()));
      }
      if (oCriteria.dealNo && oCriteria.dealNo.trim()) {
        aFilters.push(new Filter("dealNo", FilterOperator.Contains, oCriteria.dealNo.trim()));
      }
      if (oCriteria.plusMoreNo && oCriteria.plusMoreNo.trim()) {
        aFilters.push(new Filter("plusMoreNo", FilterOperator.Contains, oCriteria.plusMoreNo.trim()));
      }
      if (oCriteria.customerName && oCriteria.customerName.trim()) {
        aFilters.push(new Filter("customerName", FilterOperator.Contains, oCriteria.customerName.trim()));
      }
      if (oCriteria.mobileNumber && oCriteria.mobileNumber.trim()) {
        aFilters.push(new Filter("mobileNumber", FilterOperator.Contains, oCriteria.mobileNumber.trim()));
      }
      if (oCriteria.emailAddress && oCriteria.emailAddress.trim()) {
        aFilters.push(new Filter("emailAddress", FilterOperator.Contains, oCriteria.emailAddress.trim()));
      }

      var oTable = this.byId("customerTable");
      var oBinding = oTable.getBinding("rows") || oTable.getBinding("items");
      if (oBinding) {
        oBinding.filter(aFilters);
        MessageToast.show("Filter applied. Items found: " + oBinding.getLength());
      }
    },

    onReset: function () {
      var oModel = this.getView().getModel();
      oModel.setProperty("/searchCriteria", {
        customerNo: "",
        idNumber: "",
        accountNo: "",
        dealNo: "",
        plusMoreNo: "",
        customerName: "",
        mobileNumber: "",
        emailAddress: ""
      });

      var oTable = this.byId("customerTable");
      var oBinding = oTable.getBinding("rows") || oTable.getBinding("items");
      if (oBinding) {
        oBinding.filter([]);
      }

      MessageToast.show("Search criteria reset.");
    },

    onCreateCustomer: function () {
      var oRouter = this.getOwnerComponent().getRouter();
      oRouter.navTo("CreateCustomerWizard");
    },

    _navToDetail: function (sCustomerId) {
      if (!sCustomerId) return;
      var oRouter = this.getOwnerComponent().getRouter();
      oRouter.navTo("CustomerDetail", {
        customerId: sCustomerId
      });
    },

    onSelectCustomer: function (oEvent) {
      var oContext = oEvent.getParameter && oEvent.getParameter("rowContext");
      if (!oContext && oEvent.getSource) {
        oContext = oEvent.getSource().getBindingContext();
      }
      if (!oContext) {
        // Fallback check from selection parameter
        var iRowIndex = oEvent.getParameter("rowIndex");
        if (iRowIndex !== undefined && iRowIndex >= 0) {
          var oTable = this.byId("customerTable");
          oContext = oTable.getContextByIndex(iRowIndex);
        }
      }
      if (oContext) {
        var sCustomerId = oContext.getProperty("id");
        this._navToDetail(sCustomerId);
      }
    },

    onPressNavDetails: function (oEvent) {
      var oSource = oEvent.getSource();
      var oContext = oSource.getBindingContext();
      if (oContext) {
        var sCustomerId = oContext.getProperty("id");
        this._navToDetail(sCustomerId);
      }
    },

    onPressNavigate: function (oEvent) {
      this.onPressNavDetails(oEvent);
    },

    onOpenSalesOrder: function (oEvent) {
      var oButton = oEvent.getSource();
      var oContext = oButton.getBindingContext();
      if (!oContext) return;
      var sCustomerId = oContext.getProperty("id");

      var oRouter = this.getOwnerComponent().getRouter();
      oRouter.navTo("SalesOrder", {
        customerId: sCustomerId
      });
    },

    onExportToExcel: function () {
      var oModel = this.getView().getModel();
      var aCustomers = oModel.getProperty("/customers") || [];
      if (aCustomers.length === 0) {
        MessageToast.show("No data to export.");
        return;
      }

      var aCols = [
        { label: "Customer No", property: "customerNo", type: "string" },
        { label: "Customer Name", property: "customerName", type: "string" },
        { label: "Contact Number", property: "mobileNumber", type: "string" },
        { label: "Email Address", property: "emailAddress", type: "string" },
        { label: "Status", property: "status", type: "string" },
        { label: "Sales Org", property: "salesOrg", type: "string" }
      ];

      var oSettings = {
        workbook: { columns: aCols },
        dataSource: aCustomers,
        fileName: "Customer_Search_Export.xlsx",
        worker: false
      };

      var that = this;
      try {
        var oSheet = new Spreadsheet(oSettings);
        oSheet.build().then(function () {
          MessageToast.show("Exported customer table to Excel (.xlsx).");
        }).catch(function () {
          that._exportCSVFallback(aCustomers);
        }).finally(function () {
          oSheet.destroy();
        });
      } catch (e) {
        that._exportCSVFallback(aCustomers);
      }
    },

    onExportExcel: function () {
      this.onExportToExcel();
    },

    onExportCSV: function () {
      var oModel = this.getView().getModel();
      var aCustomers = oModel.getProperty("/customers") || [];
      if (aCustomers.length === 0) {
        MessageToast.show("No data to export.");
        return;
      }
      this._exportCSVFallback(aCustomers);
    },

    _exportCSVFallback: function (aCustomers) {
      var sBOM = "\uFEFF";
      var aHeaders = ["Customer No", "Customer Name", "Contact Number", "Email Address", "Status", "Sales Org"];

      var sCsvBody = aCustomers.map(function (c) {
        return [
          '"' + (c.customerNo || '').replace(/"/g, '""') + '"',
          '"' + (c.customerName || '').replace(/"/g, '""') + '"',
          '"' + (c.mobileNumber || '').replace(/"/g, '""') + '"',
          '"' + (c.emailAddress || '').replace(/"/g, '""') + '"',
          '"' + (c.status || '').replace(/"/g, '""') + '"',
          '"' + (c.salesOrg || '').replace(/"/g, '""') + '"'
        ].join(",");
      }).join("\r\n");

      var sCsvContent = sBOM + aHeaders.join(",") + "\r\n" + sCsvBody;
      var blob = new Blob([sCsvContent], { type: "text/csv;charset=utf-8;" });
      var url = URL.createObjectURL(blob);
      var link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", "Customer_Search_Export.csv");
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      MessageToast.show("Exported customer table to CSV.");
    },

    onNavigateMenuItemSelect: function (oEvent) {
      var oItem = oEvent.getParameter("item");
      var sKey = oItem ? oItem.getKey() : "";
      if (sKey === "SalesOrder") {
        MessageToast.show("Navigating to Sales Order application...");
      } else if (sKey === "Quotation") {
        MessageToast.show("Navigating to Quotation App...");
      } else if (oItem) {
        MessageToast.show(oItem.getText());
      }
    }
  });
});
