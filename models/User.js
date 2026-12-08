
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80
    },

    username: {
      type: String,
      trim: true,
      lowercase: true,
      unique: true,
      sparse: true,
      minlength: 3,
      maxlength: 30
    },

    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true
    },

    password: {
      type: String,
      required: true,
      minlength: 8,
      select: false
    },

    avatar: {
      type: String,
      default: ""
    },

    role: {
      type: String,
      enum: ["user", "admin"],
      default: "user"
    },

    membership: {
      plan: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Plan",
        default: null
      },

      expiresAt: {
        type: Date,
        default: null
      },

      status: {
        type: String,
        enum: ["inactive", "active", "expired"],
        default: "inactive"
      },

      emailLimit: {
        type: Number,
        default: 0
      },

      emailsSent: {
        type: Number,
        default: 0
      }
    }
  },
  {
    timestamps: true,

    toJSON: {
      virtuals: true
    },

    toObject: {
      virtuals: true
    }
  }
);


// Hash password before saving
userSchema.pre("save", async function () {
  if (!this.isModified("password")) return;

  this.password = await bcrypt.hash(this.password, 12);
});


// Compare password
userSchema.methods.comparePassword = function (value) {
  return bcrypt.compare(value, this.password);
};


// Check active membership
userSchema.methods.hasActiveMembership = function () {
  return (
    this.membership?.status === "active" &&
    this.membership?.expiresAt &&
    new Date(this.membership.expiresAt) > new Date()
  );
};


// Automatic verified badge status
userSchema.virtual("isVerified").get(function () {
  return this.hasActiveMembership();
});


module.exports = mongoose.model("User", userSchema);
