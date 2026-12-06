/* Shared numeric helpers for the interactive tools.
   Loaded as a classic <script> (not a module) so pages still work from file://.
   Everything here is a plain global function; don't declare page variables with these names. */

/* Standard normal CDF, P(Z <= z).
   Abramowitz & Stegun 26.2.17 polynomial approximation (abs. error < 7.5e-8). */
function pnorm(z){let t=1/(1+0.2316419*Math.abs(z));let d=0.3989422804014327*Math.exp(-z*z/2);let p=d*t*(0.319381530+t*(-0.356563782+t*(1.781477937+t*(-1.821255978+t*1.330274429))));return z>0?1-p:p;}

/* Seeded pseudo-random generator (linear congruential), so demos draw the same "random" data every time.
   Usage: let r = rng(42); r(); r(); ...  -> uniform numbers in [0,1). */
function rng(seed){let s=seed;return function(){s=(s*1103515245+12345)%2147483648;return s/2147483648;};}

/* Gamma function Γ(z) for real z (Lanczos approximation, g=7; ~15 significant digits).
   Uses the reflection formula for z < 0.5. */
function gamma(z){
  if(z<0.5)return Math.PI/(Math.sin(Math.PI*z)*gamma(1-z));
  let c=[0.99999999999980993,676.5203681218851,-1259.1392167224028,771.32342877765313,-176.61502916214059,
         12.507343278686905,-0.13857109526572012,9.9843695780195716e-6,1.5056327351493116e-7];
  z-=1;let x=c[0];for(let i=1;i<9;i++)x+=c[i]/(z+i);
  let t=z+7.5;return Math.sqrt(2*Math.PI)*Math.pow(t,z+0.5)*Math.exp(-t)*x;}

/* Chi-square CDF, P(X <= x) for df degrees of freedom — same meaning as R's pchisq(x, df).
   Upper-tail p-value = 1 - pchisq(x, df). Via the regularized lower incomplete gamma P(df/2, x/2). */
function pchisq(x,df){
  if(x<=0)return 0;
  let a=df/2,y=x/2,lg=Math.log(gamma(a));
  if(y<a+1){let s=1/a,term=s;for(let n=1;n<500;n++){term*=y/(a+n);s+=term;if(term<s*1e-15)break;}
    return Math.min(1,s*Math.exp(-y+a*Math.log(y)-lg));}
  // continued fraction for the upper tail (Lentz), then complement
  let b=y+1-a,C=1e300,D=1/b,h=D;
  for(let k=1;k<500;k++){let an=-k*(k-a);b+=2;D=an*D+b;if(Math.abs(D)<1e-300)D=1e-300;C=b+an/C;if(Math.abs(C)<1e-300)C=1e-300;
    D=1/D;let del=D*C;h*=del;if(Math.abs(del-1)<1e-15)break;}
  return Math.max(0,1-Math.exp(-y+a*Math.log(y)-lg)*h);}

/* Log-rank test (optionally stratified and weighted), as in R's survdiff(Surv(time,status) ~ group + strata(s), rho = rho).
   time[], status[] (1 = event, 0 = censored), group[] (0/1), strata[] optional, rho >= 0 optional.
   Weights are Fleming-Harrington S(t-)^rho, with S the Kaplan-Meier estimate of the pooled data just before t
   (within each stratum): rho = 0 is the log-rank test, rho = 1 the Peto-Peto / Prentice test.
   Returns O and E for group 1, U = weighted O - E, V, chisq = U²/V and the p-value (1 df). */
function logrank(time,status,group,strata,rho){
  rho=rho||0;
  let O=0,E=0,U=0,V=0,keys={};
  for(let i=0;i<time.length;i++)keys[strata?strata[i]:0]=1;
  Object.keys(keys).forEach(function(k){
    let idx=[];for(let i=0;i<time.length;i++)if(!strata||String(strata[i])===k)idx.push(i);
    let ts=idx.filter(function(i){return status[i]===1;}).map(function(i){return time[i];})
              .sort(function(a,b){return a-b;}).filter(function(t,j,a){return j===0||t!==a[j-1];});
    let S=1;                                                     /* pooled KM just before the current time */
    ts.forEach(function(t){let n=0,n1=0,d=0,d1=0;
      idx.forEach(function(i){if(time[i]>=t){n++;if(group[i]===1)n1++;if(time[i]===t&&status[i]===1){d++;if(group[i]===1)d1++;}}});
      const w=Math.pow(S,rho),e1=n1*d/n;
      O+=d1;E+=e1;U+=w*(d1-e1);if(n>1)V+=w*w*n1*(n-n1)*d*(n-d)/(n*n*(n-1));
      S*=1-d/n;});});
  let chisq=V>0?U*U/V:0;
  return {O:O,E:E,U:U,V:V,chisq:chisq,p:1-pchisq(chisq,1)};}

/* Cox proportional hazards model with a single covariate z, fitted by Newton-Raphson on the partial likelihood
   (Breslow's method for tied times; with no ties it is exact). Returns beta, its standard error and the
   log partial likelihood at beta and at 0. */
function coxph1(time,status,z){
  /* risk sets by running totals: go through the distinct times from the last to the first, adding everyone who
     leaves at that time before using the totals (tied events share the full risk set, as with ties = "breslow") */
  const idx=time.map((_,i)=>i).sort((a,b)=>time[b]-time[a]);
  function deriv(b){   /* log partial likelihood, score and information */
    let l=0,u=0,inf=0,s0=0,s1=0,s2=0,k=0;
    while(k<idx.length){const t=time[idx[k]];let j=k;
      for(;j<idx.length&&time[idx[j]]===t;j++){const i=idx[j],w=Math.exp(b*z[i]);s0+=w;s1+=w*z[i];s2+=w*z[i]*z[i];}
      for(let m=k;m<j;m++){const i=idx[m];if(status[i]!==1)continue;
        l+=b*z[i]-Math.log(s0);u+=z[i]-s1/s0;inf+=s2/s0-(s1/s0)*(s1/s0);}
      k=j;}
    return {l:l,u:u,inf:inf};}
  let b=0;
  for(let it=0;it<50;it++){const d=deriv(b);if(d.inf<=0)break;let step=d.u/d.inf;
    while(Math.abs(step)>5)step/=2;                               /* damp very large steps */
    b+=step;if(Math.abs(step)<1e-10)break;}
  const d=deriv(b);
  return {beta:b,se:1/Math.sqrt(d.inf),loglik:d.l,loglik0:deriv(0).l};}

/* Turnbull NPMLE for interval-censored data, intervals (L, R] (i.e. L < T <= R).
   Returns the innermost ("Turnbull") intervals [{l, r, mass}]: the only places the NPMLE can put probability.
   How the mass is spread *within* each interval is not identified by the data. */
function turnbull(L,R,iter){
  let pts=[];for(let i=0;i<L.length;i++){pts.push({v:L[i],left:true});pts.push({v:R[i],left:false});}
  // at ties a closed right end (R) comes before an open left end (L): (1,3] and (3,5] do not overlap
  pts.sort(function(a,b){return a.v-b.v||(a.left?1:0)-(b.left?1:0);});
  let I=[];for(let j=0;j+1<pts.length;j++)if(pts[j].left&&!pts[j+1].left)I.push({l:pts[j].v,r:pts[j+1].v});
  let A=L.map(function(l,i){return I.map(function(iv){return iv.l>=l&&iv.r<=R[i]?1:0;});});
  let p=I.map(function(){return 1/I.length;});
  for(let it=0;it<(iter||2000);it++){
    let np=I.map(function(){return 0;});
    A.forEach(function(row){let den=0;row.forEach(function(a,k){den+=a*p[k];});
      if(den>0)row.forEach(function(a,k){np[k]+=a*p[k]/den/A.length;});});
    p=np;}
  return I.map(function(iv,k){return {l:iv.l,r:iv.r,mass:p[k]};});}

/* Kaplan-Meier table from time[] and status[] (1 = event, 0 = censored).
   One row per distinct time: t, n at risk, d events, c censored, S (Kaplan-Meier),
   H (Nelson-Aalen cumulative hazard) and G (Greenwood sum, so that SE(log S) = sqrt(G)). */
function kaplanMeier(time, status) {
  const idx = time.map((_, i) => i).sort((a, b) => time[a] - time[b]);
  const out = [];
  let n = time.length, S = 1, H = 0, G = 0, i = 0;
  while (i < idx.length) {
    const t = time[idx[i]];
    let d = 0, c = 0;
    while (i < idx.length && time[idx[i]] === t) { if (status[idx[i]] === 1) d++; else c++; i++; }
    if (d) { S *= 1 - d / n; H += d / n; if (n > d) G += d / (n * (n - d)); }
    out.push({ t: t, n: n, d: d, c: c, S: S, H: H, G: G });
    n -= d + c;
  }
  return out;
}

/* Value at time t of the step function described by kaplanMeier() rows (1 before the first time). */
function kmAt(rows, t) {
  let s = 1;
  for (let i = 0; i < rows.length && rows[i].t <= t; i++) s = rows[i].S;
  return s;
}

/* Gaussian kernel smoother (Nadaraya-Watson): smoothed ys at each grid point, bandwidth bw.
   Optional f transforms the x axis before measuring distances (e.g. Math.log for a log-time axis). */
function kernelSmooth(xs, ys, grid, bw, f) {
  f = f || ((v) => v);
  return grid.map((g) => {
    let w = 0, s = 0;
    for (let i = 0; i < xs.length; i++) {
      const d = (f(xs[i]) - f(g)) / bw, k = Math.exp(-0.5 * d * d);
      w += k; s += k * ys[i];
    }
    return w > 1e-9 ? s / w : 0;
  });
}

/* Standard normal quantile (Abramowitz & Stegun 26.2.23; absolute error < 4.5e-4 — enough for design sketches). */
function qnorm(p) {
  const neg = p < 0.5, pp = neg ? p : 1 - p, t = Math.sqrt(-2 * Math.log(pp));
  const z = t - (2.515517 + 0.802853 * t + 0.010328 * t * t) / (1 + 1.432788 * t + 0.189269 * t * t + 0.001308 * t * t * t);
  return neg ? -z : z;
}

/* Error function (Abramowitz & Stegun 7.1.26; absolute error < 1.5e-7). */
function erf(v) {
  const s = v < 0 ? -1 : 1; v = Math.abs(v);
  const t = 1 / (1 + 0.3275911 * v);
  const y = 1 - ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-v * v);
  return s * y;
}

/* Minimise f over a vector x by the Nelder-Mead simplex method (no derivatives needed); used to fit small parametric
   models by maximum likelihood (minimise minus the log-likelihood). step sets the size of the starting simplex.
   Returns { x, f } at the best point found. */
function nelderMead(f, x0, step, iter) {
  const n = x0.length, it = iter || 2000;
  let pts = [x0.slice()];
  for (let i = 0; i < n; i++) { const p = x0.slice(); p[i] += step || 0.5; pts.push(p); }
  let vals = pts.map(f);
  for (let k = 0; k < it; k++) {
    const order = vals.map((v, i) => i).sort((a, b) => vals[a] - vals[b]);
    pts = order.map((i) => pts[i]); vals = order.map((i) => vals[i]);
    if (Math.abs(vals[n] - vals[0]) < 1e-12 * (1 + Math.abs(vals[0]))) break;
    const c = new Array(n).fill(0);
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) c[j] += pts[i][j] / n;
    const along = (a) => c.map((cj, j) => cj + a * (pts[n][j] - cj));
    const r = along(-1), fr = f(r);
    if (fr < vals[0]) { const e = along(-2), fe = f(e); if (fe < fr) { pts[n] = e; vals[n] = fe; } else { pts[n] = r; vals[n] = fr; } }
    else if (fr < vals[n - 1]) { pts[n] = r; vals[n] = fr; }
    else {
      const ct = fr < vals[n] ? along(-0.5) : along(0.5), fc = f(ct);
      if (fc < Math.min(fr, vals[n])) { pts[n] = ct; vals[n] = fc; }
      else for (let i = 1; i <= n; i++) { pts[i] = pts[i].map((v, j) => pts[0][j] + 0.5 * (v - pts[0][j])); vals[i] = f(pts[i]); }
    }
  }
  const b = vals.indexOf(Math.min(...vals));
  return { x: pts[b], f: vals[b] };
}
