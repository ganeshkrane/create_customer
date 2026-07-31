sap.ui.define([], function () {
  "use strict";

  return {
    /**
     * Format a phone number to a readable version. Non-invasive: returns original if not matched.
     * @param {string} sPhone
     */
    formatPhone: function (sPhone) {
      if (!sPhone) {
        return "";
      }
      var s = String(sPhone).replace(/[^0-9+]/g, "");
      // Simple grouping for readability: +CC AAA BBB CCCC or local 10-digit
      if (s.length > 10) {
        return s.replace(/(\+?\d{1,3})(\d{3})(\d{3})(\d{4})/, "$1 $2 $3 $4");
      } else if (s.length === 10) {
        return s.replace(/(\d{3})(\d{3})(\d{4})/, "$1 $2 $3");
      }
      return s;
    },

    /** Trim string safely */
    safeTrim: function (s) {
      return typeof s === "string" ? s.trim() : s;
    }
  };
});
