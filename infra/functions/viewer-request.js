/*
 * CloudFront Function, viewer request, runtime cloudfront-js-2.0.
 *
 * The site stack publishes this file. The runtime cannot import modules,
 * so the Node tests load it with `new Function` and call `handler`.
 *
 * Two jobs:
 * 1. Send www.rickrod.fit to the apex. A single distribution serves both
 *    names, which is cheaper than a second distribution, and the redirect
 *    is one hop to https://rickrod.fit.
 * 2. Map Next.js static-export paths onto objects. With trailingSlash,
 *    /about/ is the file about/index.html. S3 does not do that lookup.
 *    The default root object only covers "/".
 *
 * A generated response (the redirect) does not pass through the response
 * headers policy, so the redirect sets HSTS and nosniff itself.
 */

var APEX = "rickrod.fit";
var WWW = "www.rickrod.fit";

function handler(event) {
  var request = event.request;
  var host = hostName(request);

  if (host === WWW) {
    return redirectToApex(request);
  }

  var uri = request.uri || "/";
  if (uri.charAt(0) !== "/" || uri.indexOf("..") !== -1 || uri.indexOf("://") !== -1) {
    return request;
  }

  if (hasExtension(uri)) {
    return request;
  }

  request.uri = uri.charAt(uri.length - 1) === "/" ? uri + "index.html" : uri + "/index.html";
  return request;
}

function hostName(request) {
  if (!request.headers || !request.headers.host || !request.headers.host.value) {
    return "";
  }
  var host = String(request.headers.host.value).toLowerCase();
  var colon = host.indexOf(":");
  return colon === -1 ? host : host.substring(0, colon);
}

function hasExtension(uri) {
  var slash = uri.lastIndexOf("/");
  var leaf = slash === -1 ? uri : uri.substring(slash + 1);
  return leaf.indexOf(".") !== -1;
}

function redirectToApex(request) {
  return {
    statusCode: 301,
    statusDescription: "Moved Permanently",
    headers: {
      location: { value: "https://" + APEX + request.uri + queryString(request.querystring) },
      "cache-control": { value: "public, max-age=86400" },
      "strict-transport-security": {
        value: "max-age=63072000; includeSubDomains; preload",
      },
      "x-content-type-options": { value: "nosniff" },
      "referrer-policy": { value: "strict-origin-when-cross-origin" },
    },
  };
}

function queryString(querystring) {
  if (!querystring) return "";
  var parts = [];
  for (var key in querystring) {
    if (!Object.prototype.hasOwnProperty.call(querystring, key)) continue;
    var entry = querystring[key];
    if (entry.multiValue && entry.multiValue.length) {
      for (var i = 0; i < entry.multiValue.length; i++) {
        parts.push(encode(key) + "=" + encode(entry.multiValue[i].value));
      }
    } else if (!entry.value) {
      parts.push(encode(key));
    } else {
      parts.push(encode(key) + "=" + encode(entry.value));
    }
  }
  return parts.length ? "?" + parts.join("&") : "";
}

function encode(value) {
  return encodeURIComponent(value == null ? "" : String(value));
}
