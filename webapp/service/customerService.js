sap.ui.define([], function () {
  "use strict";

  return {
    /**
     * Get customers array from the main model attached to the component.
     * @param {sap.ui.core.UIComponent} oComponent
     * @returns {Array}
     */
    getCustomers: function (oComponent) {
      if (!oComponent) return [];
      var oMainModel = oComponent.getModel();
      return (oMainModel && oMainModel.getProperty && oMainModel.getProperty("/customers")) || [];
    },

    /**
     * Add a customer to the top of the customers array and update the model.
     * Keeps mutation localized to a single service.
     * @param {sap.ui.core.UIComponent} oComponent
     * @param {object} oCustomer
     */
    addCustomer: function (oComponent, oCustomer) {
      if (!oComponent || !oCustomer) return;
      var oMainModel = oComponent.getModel();
      if (!oMainModel || !oMainModel.getProperty || !oMainModel.setProperty) return;
      var aCustomers = oMainModel.getProperty("/customers") || [];
      aCustomers = aCustomers.slice();
      aCustomers.unshift(oCustomer);
      oMainModel.setProperty("/customers", aCustomers);
    }
  };
});
