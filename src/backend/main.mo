import Map "mo:core/Map";
import Text "mo:core/Text";
import Nat "mo:core/Nat";
import Principal "mo:core/Principal";
import Runtime "mo:core/Runtime";
import Iter "mo:core/Iter";
import MixinAuthorization "authorization/MixinAuthorization";
import AccessControl "authorization/access-control";



actor {
  type Amount = {
    currency : Text;
    value : Nat;
  };

  type PayPalConfig = {
    price : Amount;
    productName : Text;
    description : Text;
  };

  type PremiumUserStatus = {
    #free;
    #paid;
    #trial;
  };

  let defaultConfig = {
    price = {
      currency = "USD";
      value = 4999; // In cents
    };
    productName = "Pulse Security Scanner";
    description = "Advanced Bluetooth, Cellular, and IMSI Catcher Detection Tool";
  };

  let legacyTransactions = Map.empty<Text, ?Amount>();
  let paypalConfig = Map.singleton<Text, PayPalConfig>("default", defaultConfig);
  let discountedUsers = Map.singleton("cc_biggs@live.com", true);
  let premiumUsers = Map.empty<Text, PremiumUserStatus>();

  // Authorization using prefabricated authorization module
  let accessControlState = AccessControl.initState();
  include MixinAuthorization(accessControlState);

  // Paypal configuration
  public shared ({ caller }) func getPaypalConfig(_currency : Text) : async PayPalConfig {
    switch (paypalConfig.get("default")) {
      case (?config) { config };
      case (null) { defaultConfig };
    };
  };

  // Mark user as paid premium user
  public shared ({ caller }) func markPremiumPaid(email : Text) : async Bool {
    if (not (AccessControl.hasPermission(accessControlState, caller, #admin))) {
      Runtime.trap("Unauthorized: Only admins can mark users as paid");
    };
    let normalizedEmail = email.toLower();
    premiumUsers.add(normalizedEmail, #paid);
    true;
  };

  // Check if user is eligible for discount or free access
  public shared ({ caller }) func isDiscountedUser(email : Text) : async Bool {
    let normalizedEmail = email.toLower();
    switch (premiumUsers.get(normalizedEmail)) {
      case (?status) { switch (status) { case (#free) { return true }; case (_) { return false } } };
      case (null) {
        switch (discountedUsers.get(normalizedEmail)) {
          case (?isDiscounted) { isDiscounted };
          case (null) { false };
        };
      };
    };
  };

  // Set transaction amount
  public shared ({ caller }) func setTransactionAmount(transactionId : Text, amount : Amount) : async Bool {
    if (not (AccessControl.hasPermission(accessControlState, caller, #admin))) {
      Runtime.trap("Unauthorized: Only admins can set transaction amounts");
    };
    legacyTransactions.add(transactionId, ?amount);
    true;
  };

  // Returns the amount in cents, with currency info (stored in cents)
  public query ({ caller }) func getTransactionAmount(transactionId : Text) : async ?Amount {
    switch (legacyTransactions.get(transactionId)) {
      case (?amount) { amount };
      case (null) { null };
    };
  };

  // Returns the new amount in cents, with currency info
  public query ({ caller }) func getDefaultPrice() : async Amount {
    {
      currency = "USD";
      value = 4999; // In cents
    };
  };
};

