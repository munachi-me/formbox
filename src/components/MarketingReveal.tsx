"use client";
import { useEffect } from "react";
export function MarketingReveal(){useEffect(()=>{let cancelled=false;import("gsap").then(({gsap})=>{if(cancelled)return;gsap.fromTo("[data-hero-reveal]",{opacity:0,y:16},{opacity:1,y:0,duration:.65,stagger:.12,ease:"power2.out",clearProps:"all"});});return()=>{cancelled=true};},[]);return null}
