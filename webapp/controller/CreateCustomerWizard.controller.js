sap.ui.define([
  "sap/ui/core/mvc/Controller",
  "sap/ui/model/json/JSONModel",
  "sap/m/MessageToast",
  "sap/m/MessageBox",
  "sap/m/MessagePopover",
  "sap/m/MessageItem",
  "../utils/AddressValidation"
], function (Controller, JSONModel, MessageToast, MessageBox, MessagePopover, MessageItem, AddressValidation) {
  "use strict";

  return Controller.extend("pepkor.lifestyle.customer.controller.CreateCustomerWizard", {
    onInit: function () {
      var oRouter = this.getOwnerComponent().getRouter();
      oRouter.getRoute("CreateCustomerWizard").attachPatternMatched(this._onPatternMatched, this);
      this._setupGMapSearchGlobal();
    },

    _setupGMapSearchGlobal: function () {
      var that = this;

      // Google Maps Preset places and landmarks worldwide
      var aPresetPlaces = [
        { type: "history", key: "Uma tower, Vishal Wadi, Bhadwad Gaon, Saravali, Kalyan, Maharashtra, India", text: "Uma tower", subtext: "Vishal Wadi, Bhadwad Gaon, Saravali, Kalyan, Maharashtra, India" },
        { type: "location", key: "Uma Fertility Center, Kalyan West, Kalyan, Maharashtra, India", text: "Uma Fertility Center", subtext: "Kalyan West, Kalyan, Maharashtra, India" },
        { type: "tower", key: "Guddu Uma Tower, Maharashtra, India", text: "Guddu Uma Tower", subtext: "Maharashtra, India" },
        { type: "location", key: "Gateway of India, Apollo Bandar, Colaba, Mumbai, Maharashtra, India", text: "Gateway of India", subtext: "Apollo Bandar, Colaba, Mumbai, Maharashtra, India" },
        { type: "location", key: "Taj Mahal, Dharmapuri, Tajganj, Agra, Uttar Pradesh, India", text: "Taj Mahal", subtext: "Dharmapuri, Tajganj, Agra, Uttar Pradesh, India" },
        { type: "location", key: "Sandton City, Rivonia Rd, Sandton, Johannesburg, South Africa", text: "Sandton City Shopping Centre", subtext: "Rivonia Rd, Sandhurst, Sandton, Gauteng, South Africa" },
        { type: "location", key: "Mall of Africa, Magwa Cres, Waterfall City, Midrand, South Africa", text: "Mall of Africa", subtext: "Magwa Cres, Waterfall City, Midrand, Gauteng, South Africa" }
      ];

      window.gmapsSearchHelper = {
        currentItems: [],

        onInput: function (sVal) {
          var sQuery = (sVal || "").trim();
          var oClearBtn = document.getElementById("customGMapClearBtn");
          if (oClearBtn) {
            oClearBtn.style.display = sQuery.length > 0 ? "inline-block" : "none";
          }

          var sLower = sQuery.toLowerCase();
          var aLocal = [];

          if (!sLower) {
            aLocal = aPresetPlaces.slice(0, 5);
          } else {
            aLocal = aPresetPlaces.filter(function (p) {
              return p.text.toLowerCase().indexOf(sLower) >= 0 ||
                     p.subtext.toLowerCase().indexOf(sLower) >= 0 ||
                     p.key.toLowerCase().indexOf(sLower) >= 0;
            });

            aLocal.unshift({
              type: "location",
              key: sQuery,
              text: sQuery,
              subtext: "Search location on Google Maps worldwide"
            });
          }

          this.currentItems = aLocal;
          this.renderSuggestions(sQuery, aLocal);

          // Asynchronous geocoding autocomplete from Photon API + Nominatim API worldwide
          if (sLower.length >= 1) {
            var thatHelper = this;
            
            // 1. Photon Komoot Autocomplete API (specifically built for Ola/Uber style address typeahead)
            fetch("https://photon.komoot.io/api/?q=" + encodeURIComponent(sQuery) + "&limit=8")
              .then(function (res) { return res.json(); })
              .then(function (photonData) {
                var aPhotonFormatted = [];
                if (photonData && Array.isArray(photonData.features)) {
                  aPhotonFormatted = photonData.features.map(function (feat) {
                    var props = feat.properties || {};
                    var sName = props.name || props.street || sQuery;
                    var aSubParts = [];
                    if (props.housenumber && props.street) aSubParts.push(props.housenumber + " " + props.street);
                    else if (props.street && props.street !== sName) aSubParts.push(props.street);
                    if (props.district || props.suburb) aSubParts.push(props.district || props.suburb);
                    if (props.city && props.city !== sName) aSubParts.push(props.city);
                    if (props.state) aSubParts.push(props.state);
                    if (props.country) aSubParts.push(props.country);
                    if (props.postcode) aSubParts.push(props.postcode);

                    var coords = feat.geometry && feat.geometry.coordinates;
                    var lat = coords ? coords[1] : null;
                    var lon = coords ? coords[0] : null;

                    return {
                      type: "location",
                      key: sName + (aSubParts.length ? ", " + aSubParts.join(", ") : ""),
                      text: sName,
                      subtext: aSubParts.join(", "),
                      lat: lat,
                      lon: lon,
                      addressObj: {
                        house_number: props.housenumber || "",
                        road: props.street || "",
                        suburb: props.district || props.suburb || "",
                        city: props.city || props.town || "",
                        state: props.state || "",
                        postcode: props.postcode || "",
                        country: props.country || "India",
                        country_code: props.countrycode || ""
                      }
                    };
                  });
                }

                // Merge Local + Photon items
                var aCombined = aLocal.concat(aPhotonFormatted);
                // Deduplicate by text + subtext
                var aUnique = [];
                var mSeen = {};
                aCombined.forEach(function (item) {
                  var sSig = (item.text + "|" + item.subtext).toLowerCase();
                  if (!mSeen[sSig]) {
                    mSeen[sSig] = true;
                    aUnique.push(item);
                  }
                });

                thatHelper.currentItems = aUnique;
                thatHelper.renderSuggestions(sQuery, aUnique);
              })
              .catch(function () {});

            // 2. Nominatim OpenStreetMap API
            fetch("https://nominatim.openstreetmap.org/search?format=json&q=" + encodeURIComponent(sQuery) + "&limit=8&addressdetails=1")
              .then(function (res) { return res.json(); })
              .then(function (aApiResults) {
                if (Array.isArray(aApiResults) && aApiResults.length > 0) {
                  var aApiFormatted = aApiResults.map(function (item) {
                    var sDisplayName = item.display_name || "";
                    var aParts = sDisplayName.split(",");
                    var sMainText = item.name || aParts[0] || sQuery;
                    var sSubText = aParts.slice(1).join(",").trim();
                    return {
                      type: "location",
                      key: sDisplayName,
                      text: sMainText,
                      subtext: sSubText,
                      lat: item.lat,
                      lon: item.lon,
                      addressObj: item.address
                    };
                  });

                  var aCurrent = thatHelper.currentItems || aLocal;
                  var aMerged = aCurrent.concat(aApiFormatted);
                  var aFinalUnique = [];
                  var mSeenFinal = {};
                  aMerged.forEach(function (it) {
                    var sSig = (it.text + "|" + it.subtext).toLowerCase();
                    if (!mSeenFinal[sSig]) {
                      mSeenFinal[sSig] = true;
                      aFinalUnique.push(it);
                    }
                  });

                  thatHelper.currentItems = aFinalUnique;
                  thatHelper.renderSuggestions(sQuery, aFinalUnique);
                }
              })
              .catch(function () {});
          }
        },

        onFocus: function (sVal) {
          this.onInput(sVal);
        },

        renderSuggestions: function (sQuery, aItems) {
          var oCard = document.getElementById("customGMapSuggestionsCard");
          var oList = document.getElementById("customGMapSuggestionsList");
          if (!oCard || !oList) return;

          if (!aItems || aItems.length === 0) {
            oCard.style.display = "none";
            return;
          }

          var sHtml = "";
          var sLowerQuery = (sQuery || "").toLowerCase();

          aItems.slice(0, 8).forEach(function (item, idx) {
            var sIconSvg = '';
            if (item.type === "history") {
              sIconSvg = '<svg width="20" height="20" viewBox="0 0 24 24" fill="#5f6368" style="flex-shrink:0; margin-right:16px;"><path d="M13 3a9 9 0 0 0-9 9H1l3.89 3.89.07.14L9 12H6c0-3.87 3.13-7 7-7s7 3.13 7 7-3.13 7-7 7c-1.93 0-3.68-.79-4.94-2.06l-1.42 1.42A8.954 8.954 0 0 0 13 21a9 9 0 0 0 0-18zm-1 5v5l4.28 2.54.72-1.21-3.5-2.08V8H12z"/></svg>';
            } else if (item.type === "tower") {
              sIconSvg = '<svg width="20" height="20" viewBox="0 0 24 24" fill="#5f6368" style="flex-shrink:0; margin-right:16px;"><path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/></svg>';
            } else {
              sIconSvg = '<svg width="20" height="20" viewBox="0 0 24 24" fill="#5f6368" style="flex-shrink:0; margin-right:16px;"><path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z"/></svg>';
            }

            var sHighlightedText = item.text;
            if (sLowerQuery) {
              var iPos = item.text.toLowerCase().indexOf(sLowerQuery);
              if (iPos >= 0) {
                var sBefore = item.text.substring(0, iPos);
                var sMatch = item.text.substring(iPos, iPos + sLowerQuery.length);
                var sAfter = item.text.substring(iPos + sLowerQuery.length);
                sHighlightedText = sBefore + '<span style="font-weight:700; color:#202124;">' + sMatch + '</span>' + sAfter;
              }
            }

            sHtml += '<div onclick="window.gmapsSearchHelper.onSelectIdx(' + idx + ')" ' +
                     'onmouseover="this.style.background=\'#f1f3f4\'" onmouseout="this.style.background=\'#ffffff\'" ' +
                     'style="display:flex; align-items:center; padding:12px 18px; cursor:pointer; border-bottom:' + (idx < aItems.length - 1 ? '1px solid #f1f3f4' : 'none') + '; transition:background 0.15s;">' +
                     sIconSvg +
                     '<div style="overflow:hidden; text-overflow:ellipsis; white-space:nowrap; flex:1;">' +
                     '<span style="font-size:15px; color:#202124; font-weight:400;">' + sHighlightedText + '</span> ' +
                     '<span style="font-size:13px; color:#70757a; margin-left:6px;">' + (item.subtext || "") + '</span>' +
                     '</div>' +
                     '</div>';
          });

          oList.innerHTML = sHtml;
          oCard.style.display = "block";
        },

        onSelectIdx: function (idx) {
          var oCard = document.getElementById("customGMapSuggestionsCard");
          if (oCard) oCard.style.display = "none";

          var item = this.currentItems ? this.currentItems[idx] : null;
          if (!item) return;

          var sDisplayText = item.text + (item.subtext ? (", " + item.subtext) : "");
          var oInput = document.getElementById("customGMapInput");
          if (oInput) oInput.value = item.key || sDisplayText;

          that._handleGMapSelect(item.key || sDisplayText, item.text, item.subtext, item.addressObj, item.lat, item.lon);
        },

        onSearch: function (sValue) {
          var oCard = document.getElementById("customGMapSuggestionsCard");
          if (oCard) oCard.style.display = "none";

          if (!sValue || !sValue.trim()) {
            MessageToast.show("Please enter a location to search on Google Maps.");
            return;
          }
          that._handleGMapSelect(sValue, sValue, "", null);
        },

        onClear: function () {
          var oInput = document.getElementById("customGMapInput");
          if (oInput) oInput.value = "";
          var oClearBtn = document.getElementById("customGMapClearBtn");
          if (oClearBtn) oClearBtn.style.display = "none";
          var oCard = document.getElementById("customGMapSuggestionsCard");
          if (oCard) oCard.style.display = "none";
        },

        onLocate: function () {
          var oCard = document.getElementById("customGMapSuggestionsCard");
          if (oCard) oCard.style.display = "none";

          that.onUseCurrentLocation();
        }
      };

      document.addEventListener("click", function (evt) {
        var oContainer = document.getElementById("gmapsWidgetContainer");
        var oCard = document.getElementById("customGMapSuggestionsCard");
        if (oCard && oContainer && !oContainer.contains(evt.target)) {
          oCard.style.display = "none";
        }
      });
    },

    _getEmptyWizardData: function () {
      var sInitialMapSearch = "Kalyan, Maharashtra, India";
      var sInitialMapHtml =
        '<div id="gmapsWidgetContainer" style="width:100%; font-family: Roboto, Arial, sans-serif; position: relative; margin-bottom: 14px;">' +
          '<div style="display: flex; align-items: center; background: #ffffff; border-radius: 24px; box-shadow: 0 2px 8px rgba(0,0,0,0.18); border: 1px solid #dadce0; padding: 4px 8px 4px 16px; width: 100%; box-sizing: border-box;">' +
            '<input id="customGMapInput" type="text" value="' + sInitialMapSearch + '" placeholder="Search Google Maps (e.g. Kalyan, Mumbai, Delhi, London)..." ' +
                   'style="flex: 1; border: none; outline: none; font-size: 15px; color: #202124; background: transparent; padding: 10px 0; font-family: inherit;" ' +
                   'oninput="window.gmapsSearchHelper &amp;&amp; window.gmapsSearchHelper.onInput(this.value)" ' +
                   'onfocus="window.gmapsSearchHelper &amp;&amp; window.gmapsSearchHelper.onFocus(this.value)" ' +
                   'onkeydown="if(event.key===\'Enter\'){ window.gmapsSearchHelper &amp;&amp; window.gmapsSearchHelper.onSearch(this.value); }" />' +
            '<button id="customGMapClearBtn" type="button" title="Clear Search" onclick="window.gmapsSearchHelper &amp;&amp; window.gmapsSearchHelper.onClear()" style="display: inline-block; background: none; border: none; cursor: pointer; padding: 6px; color: #70757a; margin-right: 2px;">' +
              '<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/></svg>' +
            '</button>' +
            '<button id="customGMapSearchBtn" type="button" title="Search Location" onclick="window.gmapsSearchHelper &amp;&amp; window.gmapsSearchHelper.onSearch(document.getElementById(\'customGMapInput\').value)" style="background: none; border: none; cursor: pointer; padding: 8px; color: #5f6368; display: flex; align-items: center; justify-content: center; border-radius: 50%;">' +
              '<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M15.5 14h-.79l-.28-.27C15.41 12.59 16 11.11 16 9.5 16 5.91 13.09 3 9.5 3S3 5.91 3 9.5 5.91 16 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z"/></svg>' +
            '</button>' +
            '<div style="width: 1px; height: 24px; background: #dadce0; margin: 0 6px;"></div>' +
            '<button id="customGMapLocateBtn" type="button" title="Get My Current Location" onclick="window.gmapsSearchHelper &amp;&amp; window.gmapsSearchHelper.onLocate()" style="background: #1a73e8; color: #ffffff; border: none; border-radius: 50%; width: 36px; height: 36px; cursor: pointer; display: flex; align-items: center; justify-content: center; box-shadow: 0 1px 4px rgba(26,115,232,0.4); flex-shrink: 0;">' +
              '<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M12 8c-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4-1.79-4-4-4zm8.94 3c-.46-4.17-3.77-7.48-7.94-7.94V1h-2v2.06C6.83 3.52 3.52 6.83 3.06 11H1v2h2.06c.46 4.17 3.77 7.48 7.94 7.94V23h2v-2.06c4.17-.46 7.48-3.77 7.94-7.94H23v-2h-2.06zM12 19c-3.87 0-7-3.13-7-7s3.13-7 7-7 7 3.13 7 7-3.13 7-7 7z"/></svg>' +
            '</button>' +
          '</div>' +
          '<div id="customGMapSuggestionsCard" style="display: none; position: absolute; top: 52px; left: 0; right: 0; background: #ffffff; border-radius: 16px; box-shadow: 0 4px 20px rgba(0,0,0,0.22); border: 1px solid #dadce0; z-index: 99999; overflow: hidden; max-height: 340px; overflow-y: auto;">' +
            '<div id="customGMapSuggestionsList"></div>' +
          '</div>' +
        '</div>' +
        '<div style="width:100%; height:340px; border:1px solid #dadce0; border-radius:12px; overflow:hidden; box-shadow:0 3px 12px rgba(0,0,0,0.12);">' +
          '<iframe id="customGMapIframe" width="100%" height="100%" frameborder="0" style="border:0;" src="https://maps.google.com/maps?q=' + encodeURIComponent(sInitialMapSearch) + '&amp;z=14&amp;output=embed" allowfullscreen></iframe>' +
        '</div>';

      return {
        entityType: "Company",
        // Company fields
        customerName: "",
        companyRegNo: "",
        vatNumber: "",
        industry: "Retail & Trading",
        
        // Contact Person / Individual fields
        title: "Mr.",
        firstName: "",
        surname: "",
        idType: "SA ID Number",
        idNumber: "",
        dateOfBirth: "",
        gender: "Male",
        mobileNumber: "",
        emailAddress: "",

        // Address fields
        addressLabel: "Primary Residence",
        addressType: "House",
        complexName: "",
        unitNumber: "",
        houseNumber: "1",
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

        // Marketing & Sales Org fields
        salesOrg: "1000 - Sales Org",
        distributionChannel: "10 - Direct",
        division: "00 - Cross Division",
        preferredChannel: "Email",
        marketingConsent: "Yes",
        communication: "All Updates",
        source: "Website Lead",
        notes: "",

        // Google Map search fields
        mapSearchQuery: sInitialMapSearch,
        mapLocationStatusText: "📍 Location pinned: " + sInitialMapSearch,
        mapHtmlContent: sInitialMapHtml
      };
    },

    _handleGMapSelect: function (sKey, sText, sSubtext, oAddressObj, lat, lon) {
      var oWizardModel = this.getOwnerComponent().getModel("wizardModel");
      if (!oWizardModel) return;

      var sQuery = sKey || sText;
      var sDisplayQuery = (sText || sQuery).replace(/^📍\s*/, "");
      if (sSubtext && sDisplayQuery.indexOf(sSubtext) === -1) {
        sDisplayQuery = sDisplayQuery + ", " + sSubtext;
      }

      var oInput = document.getElementById("customGMapInput");
      if (oInput) {
        oInput.value = sDisplayQuery;
      }
      oWizardModel.setProperty("/mapSearchQuery", sDisplayQuery);

      var sMapSrc = "";
      if (lat && lon) {
        sMapSrc = "https://maps.google.com/maps?q=" + lat + "," + lon + "&z=16&output=embed";
      } else {
        sMapSrc = "https://maps.google.com/maps?q=" + encodeURIComponent(sQuery) + "&z=16&output=embed";
      }

      var oIframe = document.getElementById("customGMapIframe");
      if (oIframe) {
        oIframe.src = sMapSrc;
      }

      oWizardModel.setProperty("/mapLocationStatusText", "📍 Location selected: " + sDisplayQuery);

      this._autoFillAddressFromLocation(sQuery, sText, sSubtext, oAddressObj);

      MessageToast.show("📍 Map updated & address details auto-filled!");
    },

    _onPatternMatched: function () {
      this.resetForm();
      var that = this;
      setTimeout(function () {
        that.onUseCurrentLocation();
      }, 300);
    },

    resetForm: function () {
      var oWizardModel = this.getOwnerComponent().getModel("wizardModel");
      if (!oWizardModel) {
        oWizardModel = new JSONModel(this._getEmptyWizardData());
        this.getOwnerComponent().setModel(oWizardModel, "wizardModel");
      } else {
        oWizardModel.setData(this._getEmptyWizardData());
      }

      var oWizard = this.byId("createCustomerWizard");
      if (oWizard) {
        var oFirstStep = this.byId("stepBasicDetails");
        if (oFirstStep) {
          oWizard.discardProgress(oFirstStep);
        }
      }
    },

    onNavBack: function () {
      var oRouter = this.getOwnerComponent().getRouter();
      oRouter.navTo("CustomerSearch");
    },

    onWizardStepBack: function () {
      var oWizard = this.byId("createCustomerWizard");
      if (oWizard) {
        var sCurrentStepId = oWizard.getCurrentStep();
        if (sCurrentStepId === this.getView().createId("stepReview")) {
          oWizard.goToStep(this.byId("stepMarketing"));
        } else if (sCurrentStepId === this.getView().createId("stepMarketing")) {
          oWizard.goToStep(this.byId("stepAddress"));
        } else if (sCurrentStepId === this.getView().createId("stepAddress")) {
          oWizard.goToStep(this.byId("stepBasicDetails"));
        } else {
          this.onNavBack();
        }
      } else {
        this.onNavBack();
      }
    },

    _validateAndHighlightAddressFields: function (oAddressData) {
      var oWizardModel = this.getOwnerComponent().getModel("wizardModel");
      var aErrors = AddressValidation.validateAddressAll(oAddressData);

      var aFieldKeys = [
        "addressLabel",
        "houseNumber",
        "complexName",
        "unitNumber",
        "businessName",
        "streetName",
        "suburb",
        "cityTown",
        "province",
        "country",
        "postalCode",
        "addressInstructions",
        "deliverySchedule"
      ];

      if (oWizardModel) {
        aFieldKeys.forEach(function (sKey) {
          oWizardModel.setProperty("/" + sKey + "State", "None");
          oWizardModel.setProperty("/" + sKey + "StateText", "");
        });
      }

      var aValidationMessages = [];

      if (aErrors && aErrors.length > 0) {
        aErrors.forEach(function (err) {
          if (oWizardModel && err.field) {
            oWizardModel.setProperty("/" + err.field + "State", "Error");
            oWizardModel.setProperty("/" + err.field + "StateText", err.message);
          }
          aValidationMessages.push({
            type: "Error",
            title: err.fieldName + " Validation Error",
            subtitle: "Field: " + err.fieldName,
            description: err.message,
            field: err.field,
            fieldName: err.fieldName
          });
        });
      }

      if (oWizardModel) {
        oWizardModel.setProperty("/addressValidationMessages", aValidationMessages);
      }

      return aValidationMessages;
    },

    _clearAddressValidationState: function () {
      var oWizardModel = this.getOwnerComponent().getModel("wizardModel");
      var aFieldKeys = [
        "addressLabel",
        "houseNumber",
        "complexName",
        "unitNumber",
        "businessName",
        "streetName",
        "suburb",
        "cityTown",
        "province",
        "country",
        "postalCode",
        "addressInstructions",
        "deliverySchedule"
      ];

      if (oWizardModel) {
        aFieldKeys.forEach(function (sKey) {
          oWizardModel.setProperty("/" + sKey + "State", "None");
          oWizardModel.setProperty("/" + sKey + "StateText", "");
        });
        oWizardModel.setProperty("/addressValidationMessages", []);
      }

      if (this._oMessagePopover) {
        this._oMessagePopover.close();
      }
    },

    onAddressFieldLiveChange: function () {
      var oWizardModel = this.getOwnerComponent().getModel("wizardModel");
      if (oWizardModel) {
        this._validateAndHighlightAddressFields(oWizardModel.getData());
      }
    },

    onAddressCountryChange: function () {
      var oWizardModel = this.getOwnerComponent().getModel("wizardModel");
      if (oWizardModel) {
        this._validateAndHighlightAddressFields(oWizardModel.getData());
      }
    },

    onShowAddressMessagePopover: function (oEvent) {
      var oSource = oEvent ? oEvent.getSource() : this.byId("btnFooterMessagePopover");
      var that = this;

      if (!this._oMessagePopover) {
        this._oMessagePopover = new MessagePopover({
          activeTitlePress: function (oEvt) {
            var oItem = oEvt.getParameter("item");
            var oBindingContext = oItem.getBindingContext("wizardModel");
            if (oBindingContext) {
              var sField = oBindingContext.getProperty("field");
              var mFieldToControlId = {
                addressLabel: "inputAddressLabel",
                houseNumber: "inputHouseNumber",
                complexName: "inputTownhouseComplexName",
                unitNumber: "inputOfficeUnitNumber",
                businessName: "inputBusinessName",
                streetName: "inputStreetName",
                suburb: "inputSuburb",
                cityTown: "inputCityTown",
                province: "selectProvince",
                country: "selectCountry",
                postalCode: "inputPostalCode",
                addressInstructions: "inputAddressInstructions",
                deliverySchedule: "vboxDeliverySchedule"
              };
              if (sField && mFieldToControlId[sField]) {
                var oControl = that.byId(mFieldToControlId[sField]);
                if (oControl && oControl.focus) {
                  oControl.focus();
                }
              }
            }
          },
          items: {
            path: "wizardModel>/addressValidationMessages",
            template: new MessageItem({
              type: "{wizardModel>type}",
              title: "{wizardModel>title}",
              subtitle: "{wizardModel>subtitle}",
              description: "{wizardModel>description}"
            })
          }
        });
        this.getView().addDependent(this._oMessagePopover);
      }

      if (oSource) {
        this._oMessagePopover.toggle(oSource);
      }
    },

    _validateStep3Fields: function (oData) {
      var oWizardModel = this.getOwnerComponent().getModel("wizardModel");
      var aErrors = [];

      var sSalesOrg = (oData.salesOrg || "").trim();
      if (!sSalesOrg) {
        aErrors.push({
          field: "salesOrg",
          fieldName: "Sales Organization",
          message: "Select a Sales Organization."
        });
      }

      var sDistChannel = (oData.distributionChannel || "").trim();
      if (!sDistChannel) {
        aErrors.push({
          field: "distributionChannel",
          fieldName: "Distribution Channel",
          message: "Select a Distribution Channel."
        });
      }

      var sDivision = (oData.division || "").trim();
      if (!sDivision) {
        aErrors.push({
          field: "division",
          fieldName: "Division",
          message: "Select a Division."
        });
      }

      var sPreferredChannel = (oData.preferredChannel || "").trim();
      if (!sPreferredChannel) {
        aErrors.push({
          field: "preferredChannel",
          fieldName: "Preferred Channel",
          message: "Select a Preferred Channel."
        });
      }

      var sMarketingConsent = (oData.marketingConsent || "").trim();
      if (!sMarketingConsent) {
        aErrors.push({
          field: "marketingConsent",
          fieldName: "Marketing Consent",
          message: "Select Marketing Consent option."
        });
      }

      var sSource = (oData.source || "").trim();
      if (sSource && sSource.length > 60) {
        aErrors.push({
          field: "source",
          fieldName: "Acquisition Source",
          message: "Acquisition Source cannot exceed 60 characters."
        });
      }

      var sNotes = (oData.notes || "").trim();
      if (sNotes && sNotes.length > 200) {
        aErrors.push({
          field: "notes",
          fieldName: "Internal Notes",
          message: "Internal Notes cannot exceed 200 characters."
        });
      }

      var aFieldKeys = [
        "salesOrg",
        "distributionChannel",
        "division",
        "preferredChannel",
        "marketingConsent",
        "source",
        "notes"
      ];

      if (oWizardModel) {
        aFieldKeys.forEach(function (sKey) {
          oWizardModel.setProperty("/" + sKey + "State", "None");
          oWizardModel.setProperty("/" + sKey + "StateText", "");
        });

        if (aErrors.length > 0) {
          aErrors.forEach(function (err) {
            oWizardModel.setProperty("/" + err.field + "State", "Error");
            oWizardModel.setProperty("/" + err.field + "StateText", err.message);
          });
        }
      }

      return aErrors;
    },

    onStep3FieldChange: function () {
      var oWizardModel = this.getOwnerComponent().getModel("wizardModel");
      if (oWizardModel) {
        var aErrors = this._validateStep3Fields(oWizardModel.getData());
        var oStep = this.byId("stepMarketing");
        if (oStep) {
          oStep.setValidated(aErrors.length === 0);
        }
      }
    },

    onStepMarketingComplete: function () {
      var oWizardModel = this.getOwnerComponent().getModel("wizardModel");
      var oData = oWizardModel ? oWizardModel.getData() : {};
      var aStep3Errors = this._validateStep3Fields(oData);
      var oStep = this.byId("stepMarketing");
      if (aStep3Errors && aStep3Errors.length > 0) {
        if (oStep) {
          oStep.setValidated(false);
        }
        MessageBox.error("Step 3 Error: " + aStep3Errors[0].message);
      } else {
        if (oStep) {
          oStep.setValidated(true);
        }
      }
    },

    onWizardStepNext: function () {
      var oWizard = this.byId("createCustomerWizard");
      if (oWizard) {
        var sCurrentStepId = oWizard.getCurrentStep();
        if (sCurrentStepId === this.getView().createId("stepBasicDetails")) {
          oWizard.goToStep(this.byId("stepAddress"));
        } else if (sCurrentStepId === this.getView().createId("stepAddress")) {
          var oWizardModel = this.getOwnerComponent().getModel("wizardModel");
          var oData = oWizardModel ? oWizardModel.getData() : {};
          var aSavedAddresses = oData.savedAddresses || [];

          // If no address is saved yet, validate current form fields
          if (aSavedAddresses.length === 0) {
            var aValidationMsgs = this._validateAndHighlightAddressFields(oData);
            if (aValidationMsgs && aValidationMsgs.length > 0) {
              this.onShowAddressMessagePopover();
              MessageBox.error("Please resolve address validation errors before proceeding.");
              return;
            }
          }
          oWizard.goToStep(this.byId("stepMarketing"));
        } else if (sCurrentStepId === this.getView().createId("stepMarketing")) {
          var oWM = this.getOwnerComponent().getModel("wizardModel");
          var oStep3Data = oWM ? oWM.getData() : {};
          var aStep3Errors = this._validateStep3Fields(oStep3Data);
          if (aStep3Errors && aStep3Errors.length > 0) {
            MessageBox.error("Step 3 Validation Error: " + aStep3Errors[0].message);
            return;
          }
          oWizard.goToStep(this.byId("stepReview"));
        }
      }
    },

    onEntityTypeChange: function (oEvent) {
      var iIndex = oEvent.getParameter("selectedIndex");
      var oWizardModel = this.getOwnerComponent().getModel("wizardModel");
      var sEntityType = (iIndex === 1) ? "Company" : "Individual";
      oWizardModel.setProperty("/entityType", sEntityType);
    },

    onAddressTypeChange: function (oEvent) {
      var sKey = "";
      if (oEvent.getParameter("item")) {
        sKey = oEvent.getParameter("item").getKey();
      } else if (oEvent.getParameter("key")) {
        sKey = oEvent.getParameter("key");
      } else if (oEvent.getSource && oEvent.getSource().getSelectedKey) {
        sKey = oEvent.getSource().getSelectedKey();
      }

      if (!sKey) {
        sKey = "House";
      }

      var oWizardModel = this.getOwnerComponent().getModel("wizardModel");
      if (oWizardModel) {
        oWizardModel.setProperty("/addressType", sKey);

        // Update default address label if empty or generic
        var sCurrentLabel = oWizardModel.getProperty("/addressLabel") || "";
        if (!sCurrentLabel || sCurrentLabel.indexOf("Residence") >= 0 || sCurrentLabel.indexOf("Office") >= 0 || sCurrentLabel.indexOf("Townhouse") >= 0 || sCurrentLabel.indexOf("Flat") >= 0) {
          if (sKey === "House" || sKey === "House / Residential") {
            oWizardModel.setProperty("/addressLabel", "Primary Residence");
          } else if (sKey === "Office" || sKey === "Office / Commercial" || sKey === "Office / Business") {
            oWizardModel.setProperty("/addressLabel", "Head Office");
          } else if (sKey === "Townhouse" || sKey === "Townhouse / Estate") {
            oWizardModel.setProperty("/addressLabel", "Townhouse Unit");
          } else if (sKey === "Apartment" || sKey === "Apartment / Flat") {
            oWizardModel.setProperty("/addressLabel", "Apartment Flat");
          }
        }
        //oWizardModel.refresh(true);
      }
      MessageToast.show("Address Category selected: " + sKey);
    },

    onAddressSearchSuggest: function (oEvent) {
      var sTyped = oEvent.getParameter("suggestValue") || "";

      var oWizardModel = this.getOwnerComponent().getModel("wizardModel");
      if (!oWizardModel) return;

      oWizardModel.setProperty("/mapSearchQuery", sTyped);

      var aPresetPlaces = [
        { key: "Sandton City, Rivonia Rd, Sandton, 2196", text: "Sandton City Shopping Centre", subtext: "Rivonia Rd, Sandhurst, Sandton, Gauteng, 2196" },
        { key: "Mall of Africa, Magwa Cres, Waterfall City, Midrand, 1685", text: "Mall of Africa", subtext: "Magwa Cres, Waterfall City, Midrand, Gauteng, 1685" },
        { key: "Rosebank Mall, Cradock Ave, Rosebank, Johannesburg, 2196", text: "Rosebank Mall", subtext: "Cradock Ave, Rosebank, Johannesburg, 2196" },
        { key: "Menlyn Park Shopping Centre, Atterbury Rd, Pretoria, 0063", text: "Menlyn Park", subtext: "Atterbury Rd, Pretoria, Gauteng, 0063" },
        { key: "OR Tambo International Airport, Kempton Park, 1619", text: "OR Tambo International Airport", subtext: "Kempton Park, Gauteng, 1619" },
        { key: "V&A Waterfront, Breakwater Blvd, Cape Town, 8001", text: "V&A Waterfront", subtext: "Breakwater Blvd, Cape Town, 8001" },
        { key: "Gateway Theatre of Shopping, Umhlanga, 4319", text: "Gateway Theatre of Shopping", subtext: "Umhlanga Ridge, Durban, 4319" },
        { key: "Century City, Cape Town, 7441", text: "Century City", subtext: "Milnerton, Cape Town, Western Cape, 7441" },
        { key: "Highveld Techno Park, Oak Ave, Centurion, Pretoria, 0157", text: "Highveld Techno Park", subtext: "Centurion, Pretoria, Gauteng, 0157" },
        { key: "Blue Charm Street, Olifantsfontein, Midrand, 1685", text: "Blue Charm Street", subtext: "Olifantsfontein, Midrand, Gauteng, 1685" },
        { key: "Fourways Mall, William Nicol Dr, Fourways, 2055", text: "Fourways Mall", subtext: "William Nicol Dr, Fourways, Johannesburg, 2055" },
        { key: "Brooklyn Mall, Veale St, Pretoria, 0181", text: "Brooklyn Mall", subtext: "Veale St, Brooklyn, Pretoria, 0181" },
        { key: "Soweto Theatre, Bolani Rd, Jabulani, Soweto, 1868", text: "Soweto Theatre", subtext: "Jabulani, Soweto, Gauteng, 1868" },
        { key: "Waterfall Corner, Maxwell Dr, Midrand, 1682", text: "Waterfall Corner", subtext: "Maxwell Dr & Woodmead Dr, Waterfall, Midrand, 1682" },
        { key: "Montecasino, Montecasino Blvd, Fourways, 2055", text: "Montecasino Entertainment Complex", subtext: "Montecasino Blvd, Fourways, Sandton, 2055" },
        { key: "Nelson Mandela Square, 5th St, Sandton, 2196", text: "Nelson Mandela Square", subtext: "5th St, Sandown, Sandton, 2196" },
        { key: "Hyde Park Corner, Jan Smuts Ave, Hyde Park, 2196", text: "Hyde Park Corner", subtext: "Jan Smuts Ave, Hyde Park, Johannesburg, 2196" }
      ];

      var sLower = sTyped.toLowerCase().trim();
      var aFiltered = [];

      if (!sLower) {
        aFiltered = aPresetPlaces;
      } else {
        aFiltered = aPresetPlaces.filter(function (p) {
          return p.text.toLowerCase().indexOf(sLower) >= 0 ||
                 p.subtext.toLowerCase().indexOf(sLower) >= 0 ||
                 p.key.toLowerCase().indexOf(sLower) >= 0;
        });

        // Dynamic address prediction for custom typing
        aFiltered.unshift({
          key: sTyped + ", Gauteng, South Africa",
          text: "📍 " + sTyped,
          subtext: "Search location on Google Maps"
        });

        aFiltered.push({
          key: sTyped + " Main Road, Midrand, 1685",
          text: sTyped + " Main Road",
          subtext: "Midrand, Gauteng, 1685"
        });

        aFiltered.push({
          key: sTyped + " Commercial Park, Sandton, 2196",
          text: sTyped + " Business & Commercial Park",
          subtext: "Sandton, Johannesburg, 2196"
        });
      }

      oWizardModel.setProperty("/mapSuggestions", aFiltered);
    },

    onAddressSuggestionSelect: function (oEvent) {
      var oSelectedItem = oEvent.getParameter("selectedItem");
      if (!oSelectedItem) return;

      var sKey = oSelectedItem.getKey();
      var sText = oSelectedItem.getText();
      var sSubtext = oSelectedItem.getAdditionalText();

      var oWizardModel = this.getOwnerComponent().getModel("wizardModel");
      if (!oWizardModel) return;

      var sQuery = sKey || sText;
      var sDisplayQuery = sText.replace(/^📍\s*/, "");
      oWizardModel.setProperty("/mapSearchQuery", sDisplayQuery);

      // Update Map Iframe
      var sEncoded = encodeURIComponent(sQuery);
      var sHtml = '<div style="width:100%; height:340px; border:2px solid #0a6ed1; border-radius:8px; overflow:hidden; box-shadow:0 3px 10px rgba(0,0,0,0.12);"><iframe width="100%" height="100%" frameborder="0" style="border:0;" src="https://maps.google.com/maps?q=' + sEncoded + '&amp;z=16&amp;output=embed" allowfullscreen></iframe></div>';

      oWizardModel.setProperty("/mapHtmlContent", sHtml);
      oWizardModel.setProperty("/mapLocationStatusText", "📍 Location selected: " + sDisplayQuery);

      // Auto-fill form fields from selected location!
      this._autoFillAddressFromLocation(sQuery, sDisplayQuery, sSubtext);

      MessageToast.show("📍 Map updated & address details auto-filled!");
    },

    _autoFillAddressFromLocation: function (sQuery, sText, sSubtext, oAddressObj) {
      var oWizardModel = this.getOwnerComponent().getModel("wizardModel");
      if (!oWizardModel) return;

      if (oAddressObj) {
        var sStreet = oAddressObj.road || oAddressObj.pedestrian || oAddressObj.neighbourhood || oAddressObj.suburb || oAddressObj.amenity || oAddressObj.building || "";
        if (oAddressObj.house_number && oAddressObj.road) {
          sStreet = oAddressObj.house_number + " " + oAddressObj.road;
        }
        var sHouseNum = oAddressObj.house_number || "1";
        var sSuburb = oAddressObj.suburb || oAddressObj.residential || oAddressObj.neighbourhood || oAddressObj.subdistrict || oAddressObj.village || oAddressObj.town || "Central";
        var sCity = oAddressObj.city || oAddressObj.town || oAddressObj.village || oAddressObj.municipality || oAddressObj.county || "City Center";
        var sState = oAddressObj.state || oAddressObj.region || oAddressObj.state_district || "State";
        var sPostcode = oAddressObj.postcode || "";
        var sCountryName = oAddressObj.country || "India";
        var sCountryCode = (oAddressObj.country_code || "").toUpperCase();

        sStreet = sStreet.replace(/[^a-zA-Z0-9 .-]+/g, " ").trim();
        if (!/[a-zA-Z]/.test(sStreet)) {
          sStreet = (sText || "Main Street").replace(/[^a-zA-Z0-9 .-]+/g, " ").trim();
        }
        sSuburb = sSuburb.replace(/[^a-zA-Z '’-]+/g, " ").trim() || "Central";
        sCity = sCity.replace(/[^a-zA-Z -]+/g, " ").trim() || "City Center";

        var sCountryFull = sCountryName;
        if (sCountryCode) {
          sCountryFull = sCountryName + " (" + sCountryCode + ")";
        }

        oWizardModel.setProperty("/houseNumber", sHouseNum);
        oWizardModel.setProperty("/streetName", sStreet);
        oWizardModel.setProperty("/suburb", sSuburb);
        oWizardModel.setProperty("/cityTown", sCity);
        oWizardModel.setProperty("/province", sState);
        oWizardModel.setProperty("/postalCode", sPostcode);
        oWizardModel.setProperty("/country", sCountryFull);
      } else {
        var sSearchTerm = (sText || sQuery || "").trim();
        if (sSearchTerm) {
          var that = this;
          fetch("https://nominatim.openstreetmap.org/search?format=json&q=" + encodeURIComponent(sSearchTerm) + "&limit=1&addressdetails=1")
            .then(function (res) { return res.json(); })
            .then(function (aResults) {
              if (aResults && aResults.length > 0 && aResults[0].address) {
                that._autoFillAddressFromLocation(sQuery, sText, sSubtext, aResults[0].address);
              } else {
                that._parseTextFallback(sSearchTerm, oWizardModel);
              }
            })
            .catch(function () {
              that._parseTextFallback(sSearchTerm, oWizardModel);
            });
        }
      }
    },

    _parseTextFallback: function (sSearchTerm, oWizardModel) {
      var aParts = sSearchTerm.split(",").map(function (p) { return p.trim(); }).filter(Boolean);
      if (aParts.length >= 1) {
        var sStreet = aParts[0].replace(/[^a-zA-Z0-9 .-]+/g, " ").trim();
        if (/[a-zA-Z]/.test(sStreet)) oWizardModel.setProperty("/streetName", sStreet);
      }
      if (aParts.length >= 2) {
        var sSub = aParts[1].replace(/[^a-zA-Z '’-]+/g, " ").trim();
        if (sSub) oWizardModel.setProperty("/suburb", sSub);
      }
      if (aParts.length >= 3) {
        var sCity = aParts[2].replace(/[^a-zA-Z -]+/g, " ").trim();
        if (sCity) oWizardModel.setProperty("/cityTown", sCity);
      }
      if (aParts.length >= 4) {
        oWizardModel.setProperty("/province", aParts[3]);
      }
      if (aParts.length >= 5) {
        oWizardModel.setProperty("/country", aParts[aParts.length - 1]);
      }
    },

    onSearchAddressMap: function (oEvent) {
      var sQuery = oEvent ? oEvent.getParameter("query") : "";
      var oWizardModel = this.getOwnerComponent().getModel("wizardModel");
      if (!sQuery && oWizardModel) {
        sQuery = oWizardModel.getProperty("/mapSearchQuery");
      }

      if (!sQuery || !sQuery.trim()) {
        MessageToast.show("Please enter an address or location to search on Google Maps.");
        return;
      }

      var sCleanQuery = sQuery.trim();
      var oIframe = document.getElementById("customGMapIframe");
      if (oIframe) {
        oIframe.src = "https://maps.google.com/maps?q=" + encodeURIComponent(sCleanQuery) + "&z=15&output=embed";
      }

      var oInput = document.getElementById("customGMapInput");
      if (oInput) oInput.value = sCleanQuery;

      oWizardModel.setProperty("/mapSearchQuery", sCleanQuery);
      oWizardModel.setProperty("/mapLocationStatusText", "📍 Map location updated to: " + sCleanQuery);

      this._autoFillAddressFromLocation(sCleanQuery, sCleanQuery, "", null);

      MessageToast.show("Google Maps search updated for: " + sCleanQuery);
    },

    onUseCurrentLocation: function () {
      var oWizardModel = this.getOwnerComponent().getModel("wizardModel");
      if (!oWizardModel) return;
      var that = this;

      MessageToast.show("Detecting current location...");

      function applyLocation(lat, lng) {
        var sLocStr = lat.toFixed(4) + ", " + lng.toFixed(4);
        var sEncoded = encodeURIComponent(lat + "," + lng);

        var oIframe = document.getElementById("customGMapIframe");
        if (oIframe) {
          oIframe.src = "https://maps.google.com/maps?q=" + sEncoded + "&z=16&output=embed";
        }

        // Reverse geocode via OpenStreetMap Nominatim API to get human address worldwide
        fetch("https://nominatim.openstreetmap.org/reverse?format=json&lat=" + lat + "&lon=" + lng + "&addressdetails=1")
          .then(function (res) { return res.json(); })
          .then(function (data) {
            var sDisplayName = data.display_name || ("Current Location (" + sLocStr + ")");
            var aAddr = data.address || {};

            var oInput = document.getElementById("customGMapInput");
            if (oInput) oInput.value = sDisplayName;

            oWizardModel.setProperty("/mapSearchQuery", sDisplayName);
            oWizardModel.setProperty("/mapLocationStatusText", "📍 Current Location: " + sDisplayName);

            that._autoFillAddressFromLocation(sDisplayName, sDisplayName, "", aAddr);
            MessageToast.show("📍 Location detected!");
          })
          .catch(function () {
            var sFallback = "Current Position (" + sLocStr + ")";
            var oInput = document.getElementById("customGMapInput");
            if (oInput) oInput.value = sFallback;
            oWizardModel.setProperty("/mapSearchQuery", sFallback);
            oWizardModel.setProperty("/mapLocationStatusText", "📍 Current GPS Coordinates: " + sLocStr);
          });
      }

      function tryIPLocationFallback() {
        fetch("https://ipapi.co/json/")
          .then(function (res) { return res.json(); })
          .then(function (ipData) {
            if (ipData && ipData.latitude && ipData.longitude) {
              applyLocation(ipData.latitude, ipData.longitude);
            } else {
              fetch("https://ip-api.com/json/")
                .then(function (r2) { return r2.json(); })
                .then(function (ip2) {
                  if (ip2 && ip2.lat && ip2.lon) {
                    applyLocation(ip2.lat, ip2.lon);
                  } else {
                    MessageToast.show("Location detection unavailable.");
                  }
                })
                .catch(function () {
                  MessageToast.show("Location detection unavailable.");
                });
            }
          })
          .catch(function () {
            MessageToast.show("Location detection unavailable.");
          });
      }

      if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
          function (position) {
            applyLocation(position.coords.latitude, position.coords.longitude);
          },
          function (err) {
            // Geolocation permission denied or unavailable in iframe - use IP location fallback
            tryIPLocationFallback();
          },
          { timeout: 8000, enableHighAccuracy: true }
        );
      } else {
        tryIPLocationFallback();
      }
    },

    onSyncAddressToMap: function () {
      var oWizardModel = this.getOwnerComponent().getModel("wizardModel");
      if (!oWizardModel) return;

      var sStreet = oWizardModel.getProperty("/streetName") || "";
      var sSuburb = oWizardModel.getProperty("/suburb") || "";
      var sCity = oWizardModel.getProperty("/cityTown") || "";
      var sProvince = oWizardModel.getProperty("/province") || "";
      var sCountry = oWizardModel.getProperty("/country") || "";

      var aParts = [sStreet, sSuburb, sCity, sProvince, sCountry].filter(Boolean);
      var sAddressStr = aParts.join(", ");

      if (!sAddressStr || aParts.length <= 1) {
        MessageToast.show("Please enter street name or city details first.");
        return;
      }

      var oIframe = document.getElementById("customGMapIframe");
      if (oIframe) {
        oIframe.src = "https://maps.google.com/maps?q=" + encodeURIComponent(sAddressStr) + "&z=16&output=embed";
      }

      var oInput = document.getElementById("customGMapInput");
      if (oInput) oInput.value = sAddressStr;

      oWizardModel.setProperty("/mapSearchQuery", sAddressStr);
      oWizardModel.setProperty("/mapLocationStatusText", "📍 Map synced to address: " + sAddressStr);

      MessageToast.show("Google Maps synced to address!");
    },

    onAddNewAddress: function () {
      var oWizardModel = this.getOwnerComponent().getModel("wizardModel");
      var oData = oWizardModel ? oWizardModel.getData() : {};
      var aSavedAddresses = oData.savedAddresses ? oData.savedAddresses.slice() : [];

      if (aSavedAddresses.length >= 5) {
        MessageBox.warning("Maximum limit of 5 addresses reached per customer.");
        return;
      }

      // Validate according to rules and highlight fields
      var aValidationMessages = this._validateAndHighlightAddressFields(oData);
      if (aValidationMessages && aValidationMessages.length > 0) {
        this.onShowAddressMessagePopover();
        MessageBox.error("Address validation failed. Please check the highlighted fields.");
        return;
      }

      var sLabel = oData.addressLabel && oData.addressLabel.trim()
        ? oData.addressLabel.trim()
        : ("Address " + (aSavedAddresses.length + 1));

      var oNewAddress = {
        id: "ADDR_" + Date.now(),
        addressLabel: sLabel,
        addressType: oData.addressType || "House",
        houseNumber: oData.houseNumber || "",
        complexName: oData.complexName || "",
        unitNumber: oData.unitNumber || "",
        businessName: oData.businessName || "",
        estateName: oData.estateName || "",
        apartmentNumber: oData.apartmentNumber || "",
        streetName: oData.streetName || "",
        suburb: oData.suburb || "",
        cityTown: oData.cityTown || "",
        province: oData.province || "Gauteng",
        country: oData.country || "South Africa (ZA)",
        postalCode: oData.postalCode || "",
        addressInstructions: oData.addressInstructions || "",
        deliveryOnWeekdays: oData.deliveryOnWeekdays !== false,
        noDeliveryOnWeekends: oData.noDeliveryOnWeekends === true
      };

      aSavedAddresses.push(oNewAddress);
      oWizardModel.setProperty("/savedAddresses", aSavedAddresses);

      MessageToast.show("Address '" + sLabel + "' added successfully! (" + aSavedAddresses.length + "/5 saved)");

      // Clear field errors and hide popover
      this._clearAddressValidationState();

      // Prepare label and clear input fields for entering next address
      var nNext = aSavedAddresses.length + 1;
      var sNextLabel = nNext === 2 ? "Mom's House" : (nNext === 3 ? "Wife House" : (nNext === 4 ? "Work Place" : "New House"));

      oWizardModel.setProperty("/addressLabel", sNextLabel);
      oWizardModel.setProperty("/houseNumber", "");
      oWizardModel.setProperty("/complexName", "");
      oWizardModel.setProperty("/unitNumber", "");
      oWizardModel.setProperty("/businessName", "");
      oWizardModel.setProperty("/estateName", "");
      oWizardModel.setProperty("/apartmentNumber", "");
      oWizardModel.setProperty("/streetName", "");
      oWizardModel.setProperty("/suburb", "");
      oWizardModel.setProperty("/cityTown", "");
      oWizardModel.setProperty("/postalCode", "");
      oWizardModel.setProperty("/addressInstructions", "");
    },

    onRemoveSavedAddress: function (oEvent) {
      var oItem = oEvent.getSource().getBindingContext("wizardModel");
      var sPath = oItem.getPath();
      var idx = parseInt(sPath.split("/").pop(), 10);

      var oWizardModel = this.getOwnerComponent().getModel("wizardModel");
      var aSavedAddresses = oWizardModel.getProperty("/savedAddresses") || [];
      if (idx >= 0 && idx < aSavedAddresses.length) {
        var sRemovedLabel = aSavedAddresses[idx].addressLabel;
        aSavedAddresses.splice(idx, 1);
        oWizardModel.setProperty("/savedAddresses", aSavedAddresses);
        MessageToast.show("Address '" + sRemovedLabel + "' removed.");
      }
    },

    onWizardCompleted: function () {
      MessageToast.show("All customer details completed. Review and click 'Create Customer' in footer to save.");
    },

    onFinalizeCustomerCreation: function () {
      var oMainModel = this.getOwnerComponent().getModel();
      var oWizardModel = this.getOwnerComponent().getModel("wizardModel");
      var oData = oWizardModel ? oWizardModel.getData() : {};

      // Basic Validation
      var sCustomerName = oData.entityType === "Company" 
        ? oData.customerName 
        : ((oData.firstName || "") + " " + (oData.surname || "")).trim();

      if (!sCustomerName) {
        MessageBox.warning("Please enter a valid Customer Name or First Name & Surname.");
        return;
      }

      if (!oData.mobileNumber || !oData.emailAddress) {
        MessageBox.warning("Please provide a valid Mobile Contact Number and Email Address.");
        return;
      }

      if (!oData.savedAddresses || oData.savedAddresses.length === 0) {
        var aAddressMsgs = this._validateAndHighlightAddressFields(oData);
        if (aAddressMsgs && aAddressMsgs.length > 0) {
          this.onShowAddressMessagePopover();
          MessageBox.error("Address validation failed. Please review the highlighted mandatory address fields and error messages.");
          return;
        }
      }

      var aStep3Errors = this._validateStep3Fields(oData);
      if (aStep3Errors && aStep3Errors.length > 0) {
        MessageBox.error("Marketing & Sales Org validation failed: " + aStep3Errors[0].message);
        return;
      }

      var aCustomers = oMainModel.getProperty("/customers") || [];
      var sNextNo = "CUST100" + (aCustomers.length + 1);

      var aFinalSavedAddresses = (oData.savedAddresses && oData.savedAddresses.length > 0)
        ? oData.savedAddresses
        : [{
            id: "ADDR_1",
            addressLabel: oData.addressLabel || "Primary Residence",
            addressType: oData.addressType || "House",
            houseNumber: oData.houseNumber || "10",
            complexName: oData.complexName || "",
            unitNumber: oData.unitNumber || "",
            businessName: oData.businessName || "",
            estateName: oData.estateName || "",
            apartmentNumber: oData.apartmentNumber || "",
            streetName: oData.streetName || "Main Road",
            suburb: oData.suburb || "Olifantsfontein",
            cityTown: oData.cityTown || "Midrand",
            province: oData.province || "Gauteng",
            country: oData.country || "South Africa (ZA)",
            postalCode: oData.postalCode || "1685",
            addressInstructions: oData.addressInstructions || "Deliver to main entrance.",
            deliveryOnWeekdays: oData.deliveryOnWeekdays !== false,
            noDeliveryOnWeekends: oData.noDeliveryOnWeekends === true
          }];

      var oPrimaryAddress = aFinalSavedAddresses[0];

      var oNewCustomer = {
        id: String(Date.now()),
        customerNo: sNextNo,
        customerName: sCustomerName,
        entityType: oData.entityType || "Company",
        companyRegNo: oData.companyRegNo || "N/A",
        vatNumber: oData.vatNumber || "N/A",
        title: oData.title || "Mr.",
        firstName: oData.firstName || "",
        surname: oData.surname || "",
        idType: oData.idType || "SA ID Number",
        idNumber: oData.idNumber || "N/A",
        dateOfBirth: oData.dateOfBirth || "N/A",
        gender: oData.gender || "Male",
        mobileNumber: oData.mobileNumber,
        emailAddress: oData.emailAddress,
        status: "Active",
        customerCategory: oData.entityType === "Company" ? "Corporate" : "Private Customer",
        customerGroup: "General Key Account",
        salesOrg: oData.salesOrg || "1000 - Sales Org",
        distributionChannel: oData.distributionChannel || "10 - Direct",
        division: oData.division || "00 - Cross Division",
        industry: oData.industry || "Retail & Trading",
        language: "English",
        addressType: oPrimaryAddress.addressType || "House",
        addressLabel: oPrimaryAddress.addressLabel || "Primary Residence",
        complexName: oPrimaryAddress.complexName || "",
        unitNumber: oPrimaryAddress.unitNumber || "",
        houseNumber: oPrimaryAddress.houseNumber || "10",
        businessName: oPrimaryAddress.businessName || "",
        estateName: oPrimaryAddress.estateName || "",
        apartmentNumber: oPrimaryAddress.apartmentNumber || "",
        streetName: oPrimaryAddress.streetName || "Main Road",
        suburb: oPrimaryAddress.suburb || "Olifantsfontein",
        cityTown: oPrimaryAddress.cityTown || "Midrand",
        province: oPrimaryAddress.province || "Gauteng",
        country: oPrimaryAddress.country || "South Africa (ZA)",
        postalCode: oPrimaryAddress.postalCode || "1685",
        addressInstructions: oPrimaryAddress.addressInstructions || "Deliver to main entrance.",
        deliveryOnWeekdays: oPrimaryAddress.deliveryOnWeekdays,
        noDeliveryOnWeekends: oPrimaryAddress.noDeliveryOnWeekends,
        savedAddresses: aFinalSavedAddresses,
        preferredChannel: oData.preferredChannel || "Email",
        marketingConsent: oData.marketingConsent || "Yes",
        communication: oData.communication || "All Updates",
        source: oData.source || "Website Lead",
        accountManager: "Thabo Mbeki (Gauteng Region)",
        notes: oData.notes || "Newly created customer."
      };

      aCustomers.unshift(oNewCustomer);
      oMainModel.setProperty("/customers", aCustomers);

      MessageBox.success("Customer " + sNextNo + " (" + sCustomerName + ") created successfully!", {
        onClose: function () {
          var oRouter = this.getOwnerComponent().getRouter();
          oRouter.navTo("CustomerSearch");
        }.bind(this)
      });
    }
  });
});
