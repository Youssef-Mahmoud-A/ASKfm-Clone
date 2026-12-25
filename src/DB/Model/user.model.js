import mongoose from "mongoose";
import { GenderEnum, ProviderEnum, RoleEnum } from "../../common/enum/index.js";

const userSchema = new mongoose.Schema({

    firstName: {
        type: String,
        minLength: 2,
        maxLength: 25,
        required: true
    },

    lastName: {
        type: String,
        minLength: 2,
        maxLength: 25,
        required: true
    },

    email: {
        type: String,
        unique: true,
        required: true
    },


    password: {
        type: String,
        required: function () {
            return this.provider == ProviderEnum.SYSTEM
        }
    },

    phone: String,
    DOB: Date,
    confirmEmail: Date,
    image: String,
    coverImage: [String],
    changeCredentialsTime: Date,

    gender: {
        type: Number,
        enum: Object.values(GenderEnum),
        default: GenderEnum.MALE
    },
    role: {
        type: Number,
        enum: Object.values(RoleEnum),
        default: RoleEnum.USER
    },
    provider: {
        type: Number,
        enum: Object.values(ProviderEnum),
        default: ProviderEnum.SYSTEM
    }


}, {
    timestamps: true,
    toObject: { virtuals: true },
    toJSON: {
        virtuals: true,
        transform: (doc, ret) => {
            delete ret.password;
            delete ret.phone;
            delete ret.__v;
            return ret;
        }
    },
    strict: true,
    strictQuery: true,
    autoIndex: true
})

userSchema.virtual("username").set(function (value) {
    const [firstName, lastName] = value?.split(" ") || [];
    this.set({ firstName, lastName });
}).get(function () {
    return `${this.firstName} ${this.lastName}`
})

export const UserModel = mongoose.models.User || mongoose.model("User", userSchema)