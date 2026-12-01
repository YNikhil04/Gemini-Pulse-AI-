// Webpack = the tool that bundles our React code into files the browser can run.
// Babel (babel-loader) converts JSX -> plain JavaScript. Everything here is pure JavaScript.

const path = require("path");
const webpack = require("webpack");
const HtmlWebpackPlugin = require("html-webpack-plugin");
require("dotenv").config(); // reads API_URL from the .env file

module.exports = {
  entry: "./src/main.jsx",

  output: {
    path: path.resolve(__dirname, "dist"),
    filename: "[name].[contenthash:8].js",
    hashFunction: "sha256",
    clean: true,
    publicPath: "/",
  },

  resolve: { extensions: [".js", ".jsx"] },

  module: {
    rules: [
      // .js / .jsx files -> Babel
      { test: /\.jsx?$/, exclude: /node_modules/, use: "babel-loader" },
      // .css files -> injected into the page
      { test: /\.css$/, use: ["style-loader", "css-loader"] },
    ],
  },

  plugins: [
    // creates dist/index.html from public/index.html and adds the script tag
    new HtmlWebpackPlugin({ template: "./public/index.html" }),
    // replaces `process.env.API_URL` in our code with the real backend URL
    new webpack.DefinePlugin({
      "process.env.API_URL": JSON.stringify(process.env.API_URL || "http://localhost:5000"),
    }),
  ],

  devServer: {
    port: 5173,
    open: true,
    hot: false,         // plain live-reload on save
    historyApiFallback: true,
  },

  performance: { hints: false },
};
