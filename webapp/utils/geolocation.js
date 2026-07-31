sap.ui.define([], function () {
  "use strict";

  // Small helper module that centralizes geocoding/network calls used by the wizard.
  return {
    searchPhoton: function (sQuery, iLimit) {
      iLimit = iLimit || 8;
      if (!sQuery) return Promise.resolve([]);
      return fetch("https://photon.komoot.io/api/?q=" + encodeURIComponent(sQuery) + "&limit=" + iLimit)
        .then(function (r) { return r.json(); })
        .then(function (data) {
          if (!data || !Array.isArray(data.features)) return [];
          return data.features;
        })
        .catch(function () { return []; });
    },

    searchNominatim: function (sQuery, iLimit) {
      iLimit = iLimit || 8;
      if (!sQuery) return Promise.resolve([]);
      return fetch("https://nominatim.openstreetmap.org/search?format=json&q=" + encodeURIComponent(sQuery) + "&limit=" + iLimit + "&addressdetails=1")
        .then(function (r) { return r.json(); })
        .catch(function () { return []; });
    },

    reverseNominatim: function (lat, lon) {
      if (!lat || !lon) return Promise.resolve(null);
      return fetch("https://nominatim.openstreetmap.org/reverse?format=json&lat=" + encodeURIComponent(lat) + "&lon=" + encodeURIComponent(lon) + "&addressdetails=1")
        .then(function (r) { return r.json(); })
        .catch(function () { return null; });
    }
  };
});
