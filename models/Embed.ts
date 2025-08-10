import mongoose, { Schema, Document, models, model } from "mongoose";

export interface IEmbed extends Document {
  vidSrcUrl: string;
  ratingKey: string;
  mediaType: "movie" | "tv";
  title: string;
  summary: string;
  year: string;
  thumb: string;
  createdAt: Date;
}

const EmbedSchema = new Schema<IEmbed>(
  {
    vidSrcUrl: { type: String, required: true },
    ratingKey: { type: String, required: true },
    mediaType: { type: String, enum: ["movie", "tv"], required: true },
    title: { type: String, required: true },
    summary: { type: String, required: true },
    year: { type: String, required: true },
    thumb: { type: String, required: true },
    createdAt: { type: Date, default: Date.now },
  },
  { versionKey: false }
);

export default models.Embed || model<IEmbed>("Embed", EmbedSchema);