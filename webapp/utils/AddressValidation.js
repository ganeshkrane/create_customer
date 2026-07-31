sap.ui.define([], function () {
  "use strict";

  return {
    /**
     * Validates an address object against PDF specs per category (House, Office, Townhouse, Apartment).
     * @param {object} oAddress Address field values
     * @returns {Array} Array of error objects: [{ field: "...", fieldName: "...", message: "..." }]
     */
    validateAddressAll: function (oAddress) {
      var aErrors = [];

      if (!oAddress) {
        aErrors.push({
          field: "addressLabel",
          fieldName: "Address Information",
          message: "Please enter address details."
        });
        return aErrors;
      }

      var sRawCat = oAddress.addressType || "House";
      var sCategory = "House";
      if (sRawCat.indexOf("Office") !== -1 || sRawCat.indexOf("Commercial") !== -1 || sRawCat.indexOf("Business") !== -1) {
        sCategory = "Office";
      } else if (sRawCat.indexOf("Townhouse") !== -1 || sRawCat.indexOf("Estate") !== -1) {
        sCategory = "Townhouse";
      } else if (sRawCat.indexOf("Apartment") !== -1 || sRawCat.indexOf("Flat") !== -1) {
        sCategory = "Apartment";
      }

      // 1. Address Label (Required)
      var sLabel = (oAddress.addressLabel || "").trim();
      if (!sLabel) {
        var sDefaultExample = sCategory === "Office" ? "Office" : "Home";
        aErrors.push({
          field: "addressLabel",
          fieldName: "Address Label",
          message: 'Enter a label for this address (e.g. "' + sDefaultExample + '").'
        });
      } else if (sLabel.length < 2) {
        aErrors.push({
          field: "addressLabel",
          fieldName: "Address Label",
          message: "Label must be at least 2 characters."
        });
      } else if (sLabel.length > 40) {
        aErrors.push({
          field: "addressLabel",
          fieldName: "Address Label",
          message: "Label cannot exceed 40 characters."
        });
      } else if (!/^[a-zA-Z0-9 -]+$/.test(sLabel)) {
        aErrors.push({
          field: "addressLabel",
          fieldName: "Address Label",
          message: "Only letters, numbers, spaces, and hyphens are allowed."
        });
      }

      // 2. Category Specific Validations
      if (sCategory === "House") {
        // House Number (Required)
        var sHouseNum = (oAddress.houseNumber || "").trim();
        if (!sHouseNum) {
          aErrors.push({
            field: "houseNumber",
            fieldName: "House Number",
            message: "Enter a house or stand number."
          });
        } else if (sHouseNum.length > 10) {
          aErrors.push({
            field: "houseNumber",
            fieldName: "House Number",
            message: "House number cannot exceed 10 characters."
          });
        } else if (!/^[a-zA-Z0-9]+$/.test(sHouseNum) || /^[a-zA-Z]+$/.test(sHouseNum)) {
          aErrors.push({
            field: "houseNumber",
            fieldName: "House Number",
            message: "Only digits and letters are allowed (e.g. 10 or 10A)."
          });
        }
      } else if (sCategory === "Office") {
        // Suite / Floor (Optional)
        var sUnitOff = (oAddress.unitNumber || "").trim();
        if (sUnitOff) {
          if (sUnitOff.length > 20) {
            aErrors.push({
              field: "unitNumber",
              fieldName: "Suite / Floor",
              message: "Suite or floor cannot exceed 20 characters."
            });
          } else if (!/^[a-zA-Z0-9 -/]+$/.test(sUnitOff)) {
            aErrors.push({
              field: "unitNumber",
              fieldName: "Suite / Floor",
              message: 'Only letters, numbers, spaces, and "/" are allowed.'
            });
          }
        }

        // Business Name (Optional)
        var sBiz = (oAddress.businessName || "").trim();
        if (sBiz && sBiz.length > 80) {
          aErrors.push({
            field: "businessName",
            fieldName: "Business Name",
            message: "Business name cannot exceed 80 characters."
          });
        }

        // Delivery Schedule (Required)
        var bWeekdays = oAddress.deliveryOnWeekdays !== false;
        var bNoWeekends = oAddress.noDeliveryOnWeekends === true;
        if (!bWeekdays && !bNoWeekends) {
          aErrors.push({
            field: "deliverySchedule",
            fieldName: "Delivery Schedule",
            message: "Select at least one delivery day option."
          });
        }
      } else if (sCategory === "Townhouse") {
        // Estate Name (Required, 2 - 80 chars, letters, numbers, spaces, hyphens)
        var sEstateRaw = oAddress.complexName || oAddress.estateName || "";
        var sEstate = sEstateRaw.trim();
        if (!sEstate) {
          aErrors.push({
            field: "complexName",
            fieldName: "Estate Name",
            message: "Enter the estate name."
          });
        } else if (sEstate.length < 2) {
          aErrors.push({
            field: "complexName",
            fieldName: "Estate Name",
            message: "Estate name must be at least 2 characters."
          });
        } else if (sEstate.length > 80) {
          aErrors.push({
            field: "complexName",
            fieldName: "Estate Name",
            message: "Estate name cannot exceed 80 characters."
          });
        } else if (!/^[a-zA-Z0-9 -]+$/.test(sEstate) || sEstateRaw.startsWith(" ") || sEstateRaw.endsWith(" ")) {
          aErrors.push({
            field: "complexName",
            fieldName: "Estate Name",
            message: "Estate name contains unsupported characters."
          });
        }

        // Unit Number (Required, 1 - 10 chars, letters, numbers, spaces, hyphens)
        var sUnitNum = (oAddress.unitNumber || "").trim();
        if (!sUnitNum) {
          aErrors.push({
            field: "unitNumber",
            fieldName: "Unit Number",
            message: "Enter a unit number."
          });
        } else if (sUnitNum.length > 10 || !/^[a-zA-Z0-9 -]+$/.test(sUnitNum)) {
          aErrors.push({
            field: "unitNumber",
            fieldName: "Unit Number",
            message: "Unit number can only contain letters, numbers, and hyphens."
          });
        }
      } else if (sCategory === "Apartment") {
        // Apartment / Block Name (Required)
        var sBldg = (oAddress.complexName || "").trim();
        if (!sBldg) {
          aErrors.push({
            field: "complexName",
            fieldName: "Apartment / Block Name",
            message: "Enter the apartment or block name."
          });
        } else if (sBldg.length < 2) {
          aErrors.push({
            field: "complexName",
            fieldName: "Apartment / Block Name",
            message: "Building name must be at least 2 characters."
          });
        }

        // Apartment Number (Required)
        var sAptNum = (oAddress.unitNumber || oAddress.apartmentNumber || "").trim();
        if (!sAptNum) {
          aErrors.push({
            field: "unitNumber",
            fieldName: "Apartment Number",
            message: "Enter an apartment number."
          });
        } else if (sAptNum.length > 10) {
          aErrors.push({
            field: "unitNumber",
            fieldName: "Apartment Number",
            message: "Apartment number cannot exceed 10 characters."
          });
        }
      }

      // 3. Street Name (Required across all categories)
      var sStreetRaw = oAddress.streetName || "";
      var sStreet = sStreetRaw.trim();
      if (!sStreet) {
        aErrors.push({
          field: "streetName",
          fieldName: "Street Name",
          message: "Enter the street name."
        });
      } else if (sStreet.length < 3) {
        aErrors.push({
          field: "streetName",
          fieldName: "Street Name",
          message: "Street name must be at least 3 characters."
        });
      } else if (sStreet.length > 80) {
        aErrors.push({
          field: "streetName",
          fieldName: "Street Name",
          message: "Street name cannot exceed 80 characters."
        });
      } else if (!/^[a-zA-Z0-9 .-]+$/.test(sStreet) || sStreetRaw.startsWith(" ") || sStreetRaw.endsWith(" ")) {
        aErrors.push({
          field: "streetName",
          fieldName: "Street Name",
          message: "Street name can only contain letters, numbers, spaces, periods, and hyphens."
        });
      } else if (/^\d+$/.test(sStreet) || !/[a-zA-Z]/.test(sStreet)) {
        aErrors.push({
          field: "streetName",
          fieldName: "Street Name",
          message: "Street name must include at least one letter."
        });
      }

      // Suburb, City, Country, Province, and Postal Code are only required for House category
      if (sCategory === "House") {
        // 4. Suburb (Required)
        var sSuburb = (oAddress.suburb || "").trim();
        if (!sSuburb) {
          aErrors.push({
            field: "suburb",
            fieldName: "Suburb",
            message: "Enter the suburb."
          });
        } else if (sSuburb.length < 2) {
          aErrors.push({
            field: "suburb",
            fieldName: "Suburb",
            message: "Suburb name must be at least 2 characters."
          });
        } else if (sSuburb.length > 60) {
          aErrors.push({
            field: "suburb",
            fieldName: "Suburb",
            message: "Suburb name cannot exceed 60 characters."
          });
        } else if (!/^[a-zA-Z '’-]+$/.test(sSuburb)) {
          aErrors.push({
            field: "suburb",
            fieldName: "Suburb",
            message: "Suburb name can only contain letters, hyphens, and spaces."
          });
        }

        // 5. City / Town (Required)
        var sCity = (oAddress.cityTown || "").trim();
        if (!sCity) {
          aErrors.push({
            field: "cityTown",
            fieldName: "City / Town",
            message: "Enter the city or town."
          });
        } else if (sCity.length < 2) {
          aErrors.push({
            field: "cityTown",
            fieldName: "City / Town",
            message: "City name must be at least 2 characters."
          });
        } else if (sCity.length > 60) {
          aErrors.push({
            field: "cityTown",
            fieldName: "City / Town",
            message: "City name cannot exceed 60 characters."
          });
        } else if (!/^[a-zA-Z -]+$/.test(sCity)) {
          aErrors.push({
            field: "cityTown",
            fieldName: "City / Town",
            message: "City name cannot contain numbers or symbols."
          });
        }

        // 6. Country (Required Dropdown)
        var sCountry = (oAddress.country || "").trim();
        var aAllowedCountries = [
          "South Africa (ZA)", "South Africa", "ZA",
          "Angola (AO)", "Angola", "AO",
          "Botswana (BW)", "Botswana", "BW",
          "Eswatini (SZ)", "Eswatini", "SZ",
          "Lesotho (LS)", "Lesotho", "LS",
          "Namibia (NA)", "Namibia", "NA",
          "Zambia (ZM)", "Zambia", "ZM"
        ];
        var bValidCountry = aAllowedCountries.some(function (c) {
          return c.toLowerCase() === sCountry.toLowerCase() || sCountry.toLowerCase().indexOf(c.toLowerCase()) !== -1;
        });

        if (!sCountry) {
          aErrors.push({
            field: "country",
            fieldName: "Country",
            message: "Select a country."
          });
        } else if (!bValidCountry) {
          aErrors.push({
            field: "country",
            fieldName: "Country",
            message: "Select a country."
          });
        }

        // 7. State / Province / Region (Required Text or Dropdown)
        var sProvince = (oAddress.province || "").trim();
        var bIsZA = sCountry.toLowerCase().indexOf("south africa") !== -1 || sCountry.toLowerCase().indexOf("za") !== -1;
        var aZAProvinces = [
          "Eastern Cape",
          "Free State",
          "Gauteng",
          "KwaZulu-Natal",
          "Limpopo",
          "Mpumalanga",
          "Northern Cape",
          "North West",
          "Western Cape"
        ];

        if (!sProvince) {
          aErrors.push({
            field: "province",
            fieldName: "State / Province / Region",
            message: "Enter or select your state, province, or region."
          });
        } else if (sProvince.length < 2) {
          aErrors.push({
            field: "province",
            fieldName: "State / Province / Region",
            message: "Region must be at least 2 characters."
          });
        } else if (sProvince.length > 60) {
          aErrors.push({
            field: "province",
            fieldName: "State / Province / Region",
            message: "Region name cannot exceed 60 characters."
          });
        } else if (bIsZA) {
          var bValidZAProvince = aZAProvinces.some(function (p) {
            return p.toLowerCase() === sProvince.toLowerCase();
          });
          if (!bValidZAProvince) {
            aErrors.push({
              field: "province",
              fieldName: "State / Province / Region",
              message: "Select a valid province for South Africa."
            });
          }
        }

        // 8. Postal Code (Optional)
        var sPostal = (oAddress.postalCode || "").trim();
        if (sPostal) {
          if (bIsZA) {
            if (!/^\d{4}$/.test(sPostal)) {
              aErrors.push({
                field: "postalCode",
                fieldName: "Postal Code",
                message: "Postal code format does not match the selected country."
              });
            }
          } else if (sCountry.toLowerCase().indexOf("eswatini") !== -1 || sCountry.toLowerCase().indexOf("sz") !== -1 ||
                     sCountry.toLowerCase().indexOf("lesotho") !== -1 || sCountry.toLowerCase().indexOf("ls") !== -1) {
            if (!/^[a-zA-Z0-9]{3,4}$/.test(sPostal)) {
              aErrors.push({
                field: "postalCode",
                fieldName: "Postal Code",
                message: "Postal code format does not match the selected country."
              });
            }
          } else if (sCountry.toLowerCase().indexOf("zambia") !== -1 || sCountry.toLowerCase().indexOf("zm") !== -1 ||
                     sCountry.toLowerCase().indexOf("namibia") !== -1 || sCountry.toLowerCase().indexOf("na") !== -1) {
            if (!/^[a-zA-Z0-9]{5}$/.test(sPostal)) {
              aErrors.push({
                field: "postalCode",
                fieldName: "Postal Code",
                message: "Postal code format does not match the selected country."
              });
            }
          } else {
            if (!/^[a-zA-Z0-9 -]{3,10}$/.test(sPostal)) {
              aErrors.push({
                field: "postalCode",
                fieldName: "Postal Code",
                message: "Postal code format does not match the selected country."
              });
            }
          }
        }
      }

      // 9. Delivery / Address Instructions (Optional length check)
      var sInstructions = (oAddress.addressInstructions || "").trim();
      if (sInstructions && sInstructions.length > 200) {
        aErrors.push({
          field: "addressInstructions",
          fieldName: "Address Instructions",
          message: "Instructions cannot exceed 200 characters."
        });
      }

      return aErrors;
    },

    /**
     * Legacy single error helper
     */
    validateAddress: function (oAddress) {
      var aErrors = this.validateAddressAll(oAddress);
      return aErrors.length > 0 ? aErrors[0].message : null;
    }
  };
});
