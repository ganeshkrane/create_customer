sap.ui.define([
  "sap/ui/core/UIComponent",
  "sap/ui/model/json/JSONModel",
  "pepkor/lifestyle/customer/model/models"
], function (UIComponent, JSONModel, models) {
  "use strict";

  return UIComponent.extend("pepkor.lifestyle.customer.Component", {
    metadata: {
      manifest: "json"
    },

    /**
     * The component is initialized by UI5 automatically during the startup of the app.
     * @public
     * @override
     */
    init: function () {
      // call the base component's init function
      UIComponent.prototype.init.apply(this, arguments);

      // set the device model
      this.setModel(models.createDeviceModel(), "device");

      var sInitialMapSearch = "Olifantsfontein, Midrand, Gauteng";
      var sInitialMapHtml = '<div style="width:100%; height:340px; border:2px solid #0a6ed1; border-radius:8px; overflow:hidden; box-shadow:0 3px 10px rgba(0,0,0,0.12);"><iframe width="100%" height="100%" frameborder="0" style="border:0;" src="https://maps.google.com/maps?q=' + encodeURIComponent(sInitialMapSearch) + '&amp;z=14&amp;output=embed" allowfullscreen></iframe></div>';

      // Initialize Wizard Form State Model with blank values
      var oWizardModel = new JSONModel({
        entityType: "Company",
        customerName: "",
        companyRegNo: "",
        vatNumber: "",
        industry: "Retail & Trading",
        title: "Mr.",
        firstName: "",
        surname: "",
        idType: "SA ID Number",
        idNumber: "",
        dateOfBirth: "",
        gender: "Male",
        mobileNumber: "",
        emailAddress: "",
        addressLabel: "",
        addressType: "House",
        complexName: "",
        unitNumber: "",
        houseNumber: "",
        businessName: "",
        estateName: "",
        apartmentNumber: "",
        streetName: "",
        suburb: "",
        cityTown: "",
        province: "Gauteng",
        country: "South Africa (ZA)",
        postalCode: "",
        addressInstructions: "",
        deliveryOnWeekdays: true,
        deliveryOnWeekends: false,
        noDeliveryOnWeekends: true,
        savedAddresses: [],
        marketingConsent: "Yes",
        preferredChannel: "Email",
        salesOrg: "1000 - Sales Org",
        distributionChannel: "10 - Direct",
        division: "00 - Cross Division",
        mapSearchQuery: sInitialMapSearch,
        mapLocationStatusText: "📍 Location pinned: " + sInitialMapSearch,
        mapHtmlContent: sInitialMapHtml
      });
      this.setModel(oWizardModel, "wizardModel");

      // create the views based on the url/hash
      this.getRouter().initialize();
    }
  });
});
