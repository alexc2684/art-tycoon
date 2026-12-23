// Local WebGL texture support for apps whose web views have opaque file origins.
if (!window.artPack && !/^https?:$/.test(location.protocol)) {
 const printed=document.createElement('script');printed.src='prints.js';printed.async=false;document.head.appendChild(printed);
}
