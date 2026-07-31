sap.ui.define([
  "sap/ui/core/mvc/Controller",
  "sap/ui/model/json/JSONModel",
  "sap/m/MessageToast",
  "sap/m/MessageBox",
  "sap/m/Dialog",
  "sap/m/Button",
  "sap/m/Input",
  "sap/m/Label",
  "sap/m/Select",
  "sap/ui/core/Item",
  "sap/ui/core/Fragment",
  "sap/ui/layout/form/SimpleForm",
  "../utils/AddressValidation"
], function (Controller, JSONModel, MessageToast, MessageBox, Dialog, Button, Input, Label, Select, Item, Fragment, SimpleForm, AddressValidation) {
  "use strict";

  return Controller.extend("pepkor.lifestyle.customer.controller.CustomerDetail", {
    onInit: function () {
      var oRouter = this.getOwnerComponent().getRouter();
      oRouter.getRoute("CustomerDetail").attachPatternMatched(this._onObjectMatched, this);

      this.getView().setModel(new JSONModel({
        editBasic: false,
        editAddress: false,
        editMarketing: false
      }), "ui");
    },

    _onObjectMatched: function (oEvent) {
      var sCustomerId = oEvent.getParameter("arguments").customerId;
      this._sCustomerId = sCustomerId;

      var oUiModel = this.getView().getModel("ui");
      if (oUiModel) {
        oUiModel.setData({
          editBasic: false,
          editAddress: false,
          editMarketing: false
        });
      }

      this._reloadCustomerData();
    },

    _reloadCustomerData: function () {
      var oMainModel = this.getOwnerComponent().getModel();
      var aCustomers = oMainModel ? oMainModel.getProperty("/customers") : [];
      var oCustomer = aCustomers ? aCustomers.find(function (c) { return c.id === this._sCustomerId; }.bind(this)) : null;

      var aOrders = (oCustomer && oCustomer.orders) || [
        { orderNo: "SO-2026-9011", orderDate: "2026-07-15", amount: "R 4,850.00", status: "Completed" },
        { orderNo: "SO-2026-9142", orderDate: "2026-07-28", amount: "R 12,300.00", status: "Processing" }
      ];

      var oDetailData = Object.assign({
        customerNo: "CUST1001",
        customerName: "ABC Trading Ltd.",
        entityType: "Company",
        companyRegNo: "2026/123456/07",
        vatNumber: "4952021567",
        title: "Mr.",
        firstName: "John",
        surname: "Doe",
        idType: "SA ID Number",
        idNumber: "9410057917082",
        dateOfBirth: "05.10.1994",
        gender: "Male",
        mobileNumber: "082 123 4567",
        emailAddress: "john.doe@abctrading.co.za",
        status: "Active",
        customerCategory: "Corporate",
        customerGroup: "General Key Account",
        salesOrg: "1000 - Sales Org",
        distributionChannel: "10 - Direct",
        division: "00 - Cross Division",
        industry: "Retail & Trading",
        language: "English",
        addressType: "Office / Business",
        addressLabel: "Headquarters",
        houseNumber: "Building 4, Unit 12",
        streetName: "Blue Charm Street",
        suburb: "Olifantsfontein",
        cityTown: "Midrand",
        province: "Gauteng",
        postalCode: "1685",
        addressInstructions: "Deliver to ground floor security reception.",
        deliveryOnWeekdays: true,
        noDeliveryOnWeekends: true,
        preferredChannel: "Email",
        marketingConsent: "Yes",
        communication: "All Updates & Promotional Offers",
        source: "Website Lead",
        accountManager: "Sarah Jenkins (Gauteng Region)",
        notes: "Key strategic account for Pepkor Lifestyle.",
        orders: aOrders
      }, JSON.parse(JSON.stringify(oCustomer || {})));

      if (!oDetailData.savedAddresses || !Array.isArray(oDetailData.savedAddresses) || oDetailData.savedAddresses.length === 0) {
        oDetailData.savedAddresses = [
          {
            id: "ADDR_1",
            addressLabel: oDetailData.addressLabel || "Primary Residence",
            addressType: oDetailData.addressType || "Office / Business",
            houseNumber: oDetailData.houseNumber || "",
            unitNumber: oDetailData.unitNumber || "",
            complexName: oDetailData.complexName || "",
            businessName: oDetailData.businessName || "",
            estateName: oDetailData.estateName || "",
            apartmentNumber: oDetailData.apartmentNumber || "",
            streetName: oDetailData.streetName || "Blue Charm Street",
            suburb: oDetailData.suburb || "Olifantsfontein",
            cityTown: oDetailData.cityTown || "Midrand",
            province: oDetailData.province || "Gauteng",
            country: oDetailData.country || "South Africa (ZA)",
            postalCode: oDetailData.postalCode || "1685",
            addressInstructions: oDetailData.addressInstructions || "Deliver to reception.",
            deliveryOnWeekdays: oDetailData.deliveryOnWeekdays !== false,
            noDeliveryOnWeekends: oDetailData.noDeliveryOnWeekends === true
          }
        ];
      }

      if (oDetailData.savedAddresses && Array.isArray(oDetailData.savedAddresses)) {
        oDetailData.savedAddresses.forEach(function (addr) {
          addr.isEditing = false;
        });
      }

      this.getView().setModel(new JSONModel(oDetailData), "customer");
    },

    _syncToMainModel: function () {
      var oCustomerModel = this.getView().getModel("customer");
      if (!oCustomerModel) return;
      var oData = oCustomerModel.getData();

      var oMainModel = this.getOwnerComponent().getModel();
      var aCustomers = oMainModel ? oMainModel.getProperty("/customers") : [];
      if (aCustomers && Array.isArray(aCustomers)) {
        var nIndex = aCustomers.findIndex(function (c) {
          return c.id === oData.id || c.customerNo === oData.customerNo;
        });
        if (nIndex !== -1) {
          aCustomers[nIndex] = Object.assign({}, aCustomers[nIndex], oData);
          oMainModel.setProperty("/customers", aCustomers);
        }
      }
    },

    // Basic Details actions
    onCustomerNumberPress: function () {
      var oCustomerModel = this.getView().getModel("customer");
      var oCustomer = oCustomerModel ? oCustomerModel.getData() : null;
      var sCustNo = oCustomer ? (oCustomer.customerNo || "CUST1001") : "CUST1001";

      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(sCustNo);
      }

      if (this._oQuickViewDialog) {
        this._oQuickViewDialog.destroy();
        this._oQuickViewDialog = null;
      }

      var self = this;
      this._oQuickViewDialog = new Dialog({
        title: "Customer Summary - " + sCustNo,
        type: "Message",
        contentWidth: "380px",
        content: [
          new SimpleForm({
            editable: false,
            layout: "ResponsiveGridLayout",
            labelSpanM: 5,
            emptySpanM: 0,
            columnsM: 1,
            content: [
              new Label({ text: "Customer No." }),
              new Text({ text: "{customer>/customerNo}" }),
              new Label({ text: "Legal Name" }),
              new Text({ text: "{customer>/customerName}" }),
              new Label({ text: "Entity Type" }),
              new Text({ text: "{customer>/entityType}" }),
              new Label({ text: "Contact Number" }),
              new Text({ text: "{customer>/mobileNumber}" }),
              new Label({ text: "Email Address" }),
              new Text({ text: "{customer>/emailAddress}" }),
              new Label({ text: "Sales Org" }),
              new Text({ text: "{customer>/salesOrg}" }),
              new Label({ text: "Account Status" }),
              new Text({ text: "{customer>/status}" })
            ]
          })
        ],
        beginButton: new Button({
          text: "Copy Customer No.",
          icon: "sap-icon://copy",
          type: "Emphasized",
          press: function () {
            var sCurrentCustNo = self.getView().getModel("customer") ? self.getView().getModel("customer").getProperty("/customerNo") : sCustNo;
            if (navigator.clipboard && navigator.clipboard.writeText) {
              navigator.clipboard.writeText(sCurrentCustNo);
            }
            MessageToast.show("Customer Number " + sCurrentCustNo + " copied to clipboard!");
          }
        }),
        endButton: new Button({
          text: "Close",
          press: function () {
            if (self._oQuickViewDialog) {
              self._oQuickViewDialog.close();
            }
          }
        })
      });
      this.getView().addDependent(this._oQuickViewDialog);

      this._oQuickViewDialog.open();
      MessageToast.show("Customer Number " + sCustNo + " copied to clipboard!");
    },

    onEditBasicDetails: function () {
      this.getView().getModel("ui").setProperty("/editBasic", true);
    },

    onCancelBasicDetails: function () {
      this.getView().getModel("ui").setProperty("/editBasic", false);
      this._reloadCustomerData();
      MessageToast.show("Basic details edit cancelled.");
    },

    onSaveBasicDetails: function () {
      var oCustomer = this.getView().getModel("customer").getData();
      if (!oCustomer.customerName || !oCustomer.customerName.trim()) {
        MessageBox.error("Customer / Legal Name cannot be empty.");
        return;
      }
      this._syncToMainModel();
      this.getView().getModel("ui").setProperty("/editBasic", false);
      MessageToast.show("Basic details saved successfully.");
    },

    // Address Details actions
    onEditAddressDetails: function (oEvent) {
      if (oEvent && oEvent.getSource) {
        var oContext = oEvent.getSource().getBindingContext("customer");
        if (oContext) {
          var oModel = oContext.getModel();
          oModel.setProperty(oContext.getPath() + "/isEditing", true);
        }
      }
    },

    onCancelAddressDetails: function (oEvent) {
      if (oEvent && oEvent.getSource) {
        var oContext = oEvent.getSource().getBindingContext("customer");
        if (oContext) {
          var oModel = oContext.getModel();
          oModel.setProperty(oContext.getPath() + "/isEditing", false);
        }
      }
      this._reloadCustomerData();
      MessageToast.show("Address edit cancelled.");
    },

    onSaveAddressDetails: function (oEvent) {
      var oContext = oEvent && oEvent.getSource ? oEvent.getSource().getBindingContext("customer") : null;
      if (!oContext) {
        return;
      }
      var oModel = oContext.getModel();
      var oAddress = oModel.getProperty(oContext.getPath());

      var sError = AddressValidation.validateAddress(oAddress);
      if (sError) {
        MessageBox.error("Address '" + (oAddress.addressLabel || "Item") + "' error: " + sError);
        return;
      }

      oModel.setProperty(oContext.getPath() + "/isEditing", false);
      this._syncToMainModel();
      MessageToast.show("Address saved successfully.");
    },

    // Marketing & Info Preferences actions
    onEditMarketing: function () {
      this.getView().getModel("ui").setProperty("/editMarketing", true);
    },

    onCancelMarketing: function () {
      this.getView().getModel("ui").setProperty("/editMarketing", false);
      this._reloadCustomerData();
      MessageToast.show("Marketing preferences edit cancelled.");
    },

    onSaveMarketing: function () {
      this._syncToMainModel();
      this.getView().getModel("ui").setProperty("/editMarketing", false);
      MessageToast.show("Marketing preferences saved successfully.");
    },

    _setupGMapDialogSearchGlobal: function () {
      var that = this;
      var aPresetPlaces = [
        { type: "history", key: "Uma tower, Kalyan, Maharashtra, India", text: "Uma tower", subtext: "Vishal Wadi, Bhadwad Gaon, Kalyan, Maharashtra" },
        { type: "location", key: "Sandton City, Rivonia Rd, Sandton, Johannesburg, South Africa", text: "Sandton City Shopping Centre", subtext: "Rivonia Rd, Sandhurst, Sandton, Gauteng, South Africa" },
        { type: "location", key: "Mall of Africa, Magwa Cres, Waterfall City, Midrand, South Africa", text: "Mall of Africa", subtext: "Magwa Cres, Waterfall City, Midrand, Gauteng, South Africa" },
        { type: "location", key: "Gateway of India, Apollo Bandar, Colaba, Mumbai, Maharashtra, India", text: "Gateway of India", subtext: "Apollo Bandar, Colaba, Mumbai, Maharashtra, India" }
      ];

      window.gmapsDialogSearchHelper = {
        currentItems: [],

        onInput: function (sVal) {
          var sQuery = (sVal || "").trim();
          var oClearBtn = document.getElementById("customGMapDialogClearBtn");
          if (oClearBtn) oClearBtn.style.display = sQuery.length > 0 ? "inline-block" : "none";

          var sLower = sQuery.toLowerCase();
          var aLocal = !sLower ? aPresetPlaces.slice(0, 5) : aPresetPlaces.filter(function (p) {
            return p.text.toLowerCase().indexOf(sLower) >= 0 || p.subtext.toLowerCase().indexOf(sLower) >= 0;
          });

          if (sLower) {
            aLocal.unshift({ type: "location", key: sQuery, text: sQuery, subtext: "Search location on Google Maps worldwide" });
          }

          this.currentItems = aLocal;
          this.renderSuggestions(sQuery, aLocal);

          if (sLower.length >= 1) {
            var thatHelper = this;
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
                    return {
                      type: "location",
                      key: sName + (aSubParts.length ? ", " + aSubParts.join(", ") : ""),
                      text: sName,
                      subtext: aSubParts.join(", "),
                      lat: coords ? coords[1] : null,
                      lon: coords ? coords[0] : null,
                      addressObj: {
                        houseNumber: props.housenumber || "",
                        street: props.street || "",
                        suburb: props.district || props.suburb || "",
                        city: props.city || props.town || "",
                        state: props.state || "",
                        postcode: props.postcode || "",
                        country: props.country || "South Africa"
                      }
                    };
                  });
                }
                var aCombined = aLocal.concat(aPhotonFormatted);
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
          }
        },

        onFocus: function (sVal) { this.onInput(sVal); },

        renderSuggestions: function (sQuery, aItems) {
          var oCard = document.getElementById("customGMapDialogSuggestionsCard");
          var oList = document.getElementById("customGMapDialogSuggestionsList");
          if (!oCard || !oList) return;
          if (!aItems || aItems.length === 0) {
            oCard.style.display = "none";
            return;
          }
          var sHtml = "";
          aItems.slice(0, 8).forEach(function (item, idx) {
            var sIconSvg = '<svg width="20" height="20" viewBox="0 0 24 24" fill="#5f6368" style="flex-shrink:0; margin-right:16px;"><path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z"/></svg>';
            sHtml += '<div onclick="window.gmapsDialogSearchHelper.onSelectIdx(' + idx + ')" ' +
                     'onmouseover="this.style.background=\'#f1f3f4\'" onmouseout="this.style.background=\'#ffffff\'" ' +
                     'style="display:flex; align-items:center; padding:12px 18px; cursor:pointer; border-bottom:1px solid #f1f3f4; transition:background 0.15s;">' +
                     sIconSvg +
                     '<div style="overflow:hidden; text-overflow:ellipsis; white-space:nowrap; flex:1;">' +
                     '<span style="font-size:15px; color:#202124; font-weight:400;">' + item.text + '</span> ' +
                     '<span style="font-size:13px; color:#70757a; margin-left:6px;">' + (item.subtext || "") + '</span>' +
                     '</div></div>';
          });
          oList.innerHTML = sHtml;
          oCard.style.display = "block";
        },

        onSelectIdx: function (idx) {
          var oCard = document.getElementById("customGMapDialogSuggestionsCard");
          if (oCard) oCard.style.display = "none";
          var item = this.currentItems ? this.currentItems[idx] : null;
          if (!item) return;
          var sDisplayText = item.text + (item.subtext ? (", " + item.subtext) : "");
          var oInput = document.getElementById("customGMapDialogInput");
          if (oInput) oInput.value = item.key || sDisplayText;
          that._handleGMapDialogSelect(item.key || sDisplayText, item.text, item.subtext, item.addressObj, item.lat, item.lon);
        },

        onSearch: function (sValue) {
          var oCard = document.getElementById("customGMapDialogSuggestionsCard");
          if (oCard) oCard.style.display = "none";
          if (!sValue || !sValue.trim()) return;
          that._handleGMapDialogSelect(sValue, sValue, "", null);
        },

        onClear: function () {
          var oInput = document.getElementById("customGMapDialogInput");
          if (oInput) oInput.value = "";
          var oClearBtn = document.getElementById("customGMapDialogClearBtn");
          if (oClearBtn) oClearBtn.style.display = "none";
          var oCard = document.getElementById("customGMapDialogSuggestionsCard");
          if (oCard) oCard.style.display = "none";
        },

        onLocate: function () {
          if (navigator.geolocation) {
            navigator.geolocation.getCurrentPosition(function (pos) {
              var lat = pos.coords.latitude;
              var lon = pos.coords.longitude;
              that._handleGMapDialogSelect("My Location", "Current Location", "", null, lat, lon);
            });
          }
        }
      };
    },

    _handleGMapDialogSelect: function (sQuery, sText, sSubtext, oAddressObj, lat, lon) {
      if (!this._oAddAddressDialog) return;
      var oNewAddrModel = this._oAddAddressDialog.getModel("newAddr");
      if (!oNewAddrModel) return;

      var sDisplayQuery = (sText || sQuery).replace(/^📍\s*/, "");
      if (sSubtext && sDisplayQuery.indexOf(sSubtext) === -1) {
        sDisplayQuery = sDisplayQuery + ", " + sSubtext;
      }

      var oInput = document.getElementById("customGMapDialogInput");
      if (oInput) oInput.value = sDisplayQuery;

      var sMapSrc = (lat && lon)
        ? "https://maps.google.com/maps?q=" + lat + "," + lon + "&z=16&output=embed"
        : "https://maps.google.com/maps?q=" + encodeURIComponent(sQuery) + "&z=16&output=embed";

      var oIframe = document.getElementById("customGMapDialogIframe");
      if (oIframe) oIframe.src = sMapSrc;

      oNewAddrModel.setProperty("/mapLocationStatusText", "📍 Location selected: " + sDisplayQuery);

      if (oAddressObj) {
        if (oAddressObj.houseNumber) oNewAddrModel.setProperty("/houseNumber", oAddressObj.houseNumber);
        if (oAddressObj.street) oNewAddrModel.setProperty("/streetName", oAddressObj.street);
        if (oAddressObj.suburb) oNewAddrModel.setProperty("/suburb", oAddressObj.suburb);
        if (oAddressObj.city) oNewAddrModel.setProperty("/cityTown", oAddressObj.city);
        if (oAddressObj.state) oNewAddrModel.setProperty("/province", oAddressObj.state);
        if (oAddressObj.postcode) oNewAddrModel.setProperty("/postalCode", oAddressObj.postcode);
      } else {
        var aParts = sDisplayQuery.split(",").map(function (p) { return p.trim(); });
        if (aParts.length >= 1) oNewAddrModel.setProperty("/streetName", aParts[0]);
        if (aParts.length >= 2) oNewAddrModel.setProperty("/suburb", aParts[1]);
        if (aParts.length >= 3) oNewAddrModel.setProperty("/cityTown", aParts[2]);
      }

      MessageToast.show("📍 Map updated & address details auto-filled!");
    },

    onAddNewAddressDialog: function () {
      var oCustomerModel = this.getView().getModel("customer");
      var aSavedAddresses = oCustomerModel.getProperty("/savedAddresses") || [];
      if (aSavedAddresses.length >= 5) {
        MessageBox.warning("Maximum limit of 5 addresses reached per customer.");
        return;
      }

      var nNext = aSavedAddresses.length + 1;
      var sDefaultLabel = nNext === 2 ? "Mom's House" : (nNext === 3 ? "Wife House" : (nNext === 4 ? "Work Place" : "New House"));

      var sInitialMapSearch = "Midrand, Gauteng, South Africa";
      var sInitialMapHtml =
        '<div id="gmapsDialogWidgetContainer" style="width:100%; font-family: Roboto, Arial, sans-serif; position: relative; margin-bottom: 14px;">' +
          '<div style="display: flex; align-items: center; background: #ffffff; border-radius: 24px; box-shadow: 0 2px 8px rgba(0,0,0,0.18); border: 1px solid #dadce0; padding: 4px 8px 4px 16px; width: 100%; box-sizing: border-box;">' +
            '<input id="customGMapDialogInput" type="text" value="' + sInitialMapSearch + '" placeholder="Search Google Maps (e.g. Kalyan, Midrand, Sandton, London)..." ' +
                   'style="flex: 1; border: none; outline: none; font-size: 15px; color: #202124; background: transparent; padding: 10px 0; font-family: inherit;" ' +
                   'oninput="window.gmapsDialogSearchHelper &amp;&amp; window.gmapsDialogSearchHelper.onInput(this.value)" ' +
                   'onfocus="window.gmapsDialogSearchHelper &amp;&amp; window.gmapsDialogSearchHelper.onFocus(this.value)" ' +
                   'onkeydown="if(event.key===\'Enter\'){ window.gmapsDialogSearchHelper &amp;&amp; window.gmapsDialogSearchHelper.onSearch(this.value); }" />' +
            '<button id="customGMapDialogClearBtn" type="button" title="Clear Search" onclick="window.gmapsDialogSearchHelper &amp;&amp; window.gmapsDialogSearchHelper.onClear()" style="display: inline-block; background: none; border: none; cursor: pointer; padding: 6px; color: #70757a; margin-right: 2px;">' +
              '<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/></svg>' +
            '</button>' +
            '<button id="customGMapDialogSearchBtn" type="button" title="Search Location" onclick="window.gmapsDialogSearchHelper &amp;&amp; window.gmapsDialogSearchHelper.onSearch(document.getElementById(\'customGMapDialogInput\').value)" style="background: none; border: none; cursor: pointer; padding: 8px; color: #5f6368; display: flex; align-items: center; justify-content: center; border-radius: 50%;">' +
              '<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M15.5 14h-.79l-.28-.27C15.41 12.59 16 11.11 16 9.5 16 5.91 13.09 3 9.5 3S3 5.91 3 9.5 5.91 16 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z"/></svg>' +
            '</button>' +
            '<div style="width: 1px; height: 24px; background: #dadce0; margin: 0 6px;"></div>' +
            '<button id="customGMapDialogLocateBtn" type="button" title="Get My Current Location" onclick="window.gmapsDialogSearchHelper &amp;&amp; window.gmapsDialogSearchHelper.onLocate()" style="background: #1a73e8; color: #ffffff; border: none; border-radius: 50%; width: 36px; height: 36px; cursor: pointer; display: flex; align-items: center; justify-content: center; box-shadow: 0 1px 4px rgba(26,115,232,0.4); flex-shrink: 0;">' +
              '<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M12 8c-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4-1.79-4-4-4zm8.94 3c-.46-4.17-3.77-7.48-7.94-7.94V1h-2v2.06C6.83 3.52 3.52 6.83 3.06 11H1v2h2.06c.46 4.17 3.77 7.48 7.94 7.94V23h2v-2.06c4.17-.46 7.48-3.77 7.94-7.94H23v-2h-2.06zM12 19c-3.87 0-7-3.13-7-7s3.13-7 7-7 7 3.13 7 7-3.13 7-7 7z"/></svg>' +
            '</button>' +
          '</div>' +
          '<div id="customGMapDialogSuggestionsCard" style="display: none; position: absolute; top: 52px; left: 0; right: 0; background: #ffffff; border-radius: 16px; box-shadow: 0 4px 20px rgba(0,0,0,0.22); border: 1px solid #dadce0; z-index: 99999; overflow: hidden; max-height: 340px; overflow-y: auto;">' +
            '<div id="customGMapDialogSuggestionsList"></div>' +
          '</div>' +
        '</div>' +
        '<div style="width:100%; height:340px; border:1px solid #dadce0; border-radius:12px; overflow:hidden; box-shadow:0 3px 12px rgba(0,0,0,0.12);">' +
          '<iframe id="customGMapDialogIframe" width="100%" height="100%" frameborder="0" style="border:0;" src="https://maps.google.com/maps?q=' + encodeURIComponent(sInitialMapSearch) + '&amp;z=14&amp;output=embed" allowfullscreen></iframe>' +
        '</div>';

      var oNewAddrModel = new JSONModel({
        addressType: "House",
        addressLabel: sDefaultLabel,
        houseNumber: "",
        complexName: "",
        unitNumber: "",
        businessName: "",
        estateName: "",
        apartmentNumber: "",
        streetName: "",
        suburb: "",
        cityTown: "",
        province: "Gauteng",
        country: "South Africa (ZA)",
        postalCode: "",
        addressInstructions: "Deliver during office hours",
        deliveryOnWeekdays: true,
        noDeliveryOnWeekends: true,
        mapSearchQuery: sInitialMapSearch,
        mapLocationStatusText: "📍 Location pinned: " + sInitialMapSearch,
        mapHtmlContent: sInitialMapHtml
      });

      this._setupGMapDialogSearchGlobal();

      var self = this;
      if (!this._oAddAddressDialog) {
        Fragment.load({
          id: this.getView().getId(),
          name: "pepkor.lifestyle.customer.view.AddAddressDialog",
          controller: this
        }).then(function (oDialog) {
          self._oAddAddressDialog = oDialog;
          self.getView().addDependent(self._oAddAddressDialog);
          self._oAddAddressDialog.setModel(oNewAddrModel, "newAddr");
          self._oAddAddressDialog.open();
        });
      } else {
        this._oAddAddressDialog.setModel(oNewAddrModel, "newAddr");
        this._oAddAddressDialog.open();
      }
    },

    onSaveDialogAddress: function () {
      if (!this._oAddAddressDialog) return;
      var oNewAddrModel = this._oAddAddressDialog.getModel("newAddr");
      var oData = oNewAddrModel ? oNewAddrModel.getData() : {};

      var oCustomerModel = this.getView().getModel("customer");
      var aSavedAddresses = oCustomerModel.getProperty("/savedAddresses") ? oCustomerModel.getProperty("/savedAddresses").slice() : [];

      if (aSavedAddresses.length >= 5) {
        MessageBox.warning("Maximum limit of 5 addresses reached per customer.");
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
        noDeliveryOnWeekends: oData.noDeliveryOnWeekends === true,
        isEditing: false
      };

      var aErrors = AddressValidation.validateAddressAll(oNewAddress);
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
        "addressInstructions"
      ];

      aFieldKeys.forEach(function (sKey) {
        oNewAddrModel.setProperty("/" + sKey + "State", "None");
        oNewAddrModel.setProperty("/" + sKey + "StateText", "");
      });

      if (aErrors && aErrors.length > 0) {
        aErrors.forEach(function (err) {
          if (err.field) {
            oNewAddrModel.setProperty("/" + err.field + "State", "Error");
            oNewAddrModel.setProperty("/" + err.field + "StateText", err.message);
          }
        });
        MessageBox.error(aErrors[0].message);
        return;
      }

      aSavedAddresses.push(oNewAddress);
      oCustomerModel.setProperty("/savedAddresses", aSavedAddresses);
      this._updateMainCustomerSavedAddresses(aSavedAddresses);

      MessageToast.show("Address '" + sLabel + "' saved successfully!");
      this._oAddAddressDialog.close();
    },

    onCancelDialogAddress: function () {
      if (this._oAddAddressDialog) {
        this._oAddAddressDialog.close();
      }
    },

    onDeleteCustomerAddress: function (oEvent) {
      var oItem = oEvent.getSource().getBindingContext("customer");
      var sPath = oItem.getPath();
      var idx = parseInt(sPath.split("/").pop(), 10);

      var oCustomerModel = this.getView().getModel("customer");
      var aSavedAddresses = oCustomerModel.getProperty("/savedAddresses") || [];
      if (idx >= 0 && idx < aSavedAddresses.length) {
        if (aSavedAddresses.length === 1) {
          MessageBox.warning("A customer must have at least one address.");
          return;
        }
        var sRemovedLabel = aSavedAddresses[idx].addressLabel;
        aSavedAddresses.splice(idx, 1);
        oCustomerModel.setProperty("/savedAddresses", aSavedAddresses);
        this._updateMainCustomerSavedAddresses(aSavedAddresses);
        MessageToast.show("Removed address '" + sRemovedLabel + "'.");
      }
    },

    _updateMainCustomerSavedAddresses: function (aSavedAddresses) {
      var oMainModel = this.getOwnerComponent().getModel();
      var aCustomers = oMainModel ? oMainModel.getProperty("/customers") : [];
      if (aCustomers && Array.isArray(aCustomers)) {
        var oCustomer = aCustomers.find(function (c) { return c.id === this._sCustomerId; }.bind(this));
        if (oCustomer) {
          oCustomer.savedAddresses = aSavedAddresses;
          oMainModel.setProperty("/customers", aCustomers);
        }
      }
    },

    onNavBack: function () {
      var oRouter = this.getOwnerComponent().getRouter();
      oRouter.navTo("CustomerSearch");
    },

    onOpenSalesOrder: function () {
      var oRouter = this.getOwnerComponent().getRouter();
      oRouter.navTo("SalesOrder", {
        customerId: this._sCustomerId || "1"
      });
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
