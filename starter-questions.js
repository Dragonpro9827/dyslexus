// Sample questions shown in Math 1, week 1 the first time the page is opened.
const STARTER_QUESTIONS = [
  {
    chapter: "Chapter 1",
    reference: "Exercise 1.1, question 1",
    title: "Distinct real roots",
    prompt: "Solve the following homogeneous differential equation.\n\nGive the general solution.",
    equation: "y'' - 5y' + 6y = 0",
    solutionEquation:
      "r^2 - 5r + 6 = 0 \\\\\n(r - 2)(r - 3) = 0 \\\\\nr_1 = 2,\\quad r_2 = 3 \\\\\ny = C_1e^{2x} + C_2e^{3x}",
    notes:
      "Try $y = e^{rx}$ to get the characteristic equation. Its two roots are distinct, so the general solution is a combination of two exponentials.\n\nFor two distinct real roots $r_1$ and $r_2$, use $y = C_1e^{r_1x} + C_2e^{r_2x}$.",
    photo:
      "data:image/svg+xml;charset=UTF-8,%0A%20%20%20%20%20%20%20%20%20%20%20%20%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22900%22%20height%3D%22560%22%20viewBox%3D%220%200%20900%20560%22%3E%0A%20%20%20%20%20%20%20%20%20%20%20%20%20%20%20%20%3Crect%20width%3D%22900%22%20height%3D%22560%22%20fill%3D%22%23eee9dd%22%2F%3E%0A%20%20%20%20%20%20%20%20%20%20%20%20%20%20%20%20%3Cpath%20d%3D%22M70%20105H830M70%20175H830M70%20245H830M70%20315H830M70%20385H830M70%20455H830%22%20stroke%3D%22%23c9d7e2%22%20stroke-width%3D%222%22%2F%3E%0A%20%20%20%20%20%20%20%20%20%20%20%20%20%20%20%20%3Ctext%20x%3D%2275%22%20y%3D%2275%22%20font-family%3D%22cursive%22%20font-size%3D%2232%22%20fill%3D%22%231f4c72%22%3EWorked%20solution%3C%2Ftext%3E%0A%20%20%20%20%20%20%20%20%20%20%20%20%20%20%20%20%3Ctext%20x%3D%2290%22%20y%3D%22145%22%20font-family%3D%22cursive%22%20font-size%3D%2230%22%20fill%3D%22%23243b53%22%3Er%C2%B2%20%E2%88%92%205r%20%2B%206%20%3D%200%3C%2Ftext%3E%0A%20%20%20%20%20%20%20%20%20%20%20%20%20%20%20%20%3Ctext%20x%3D%2290%22%20y%3D%22215%22%20font-family%3D%22cursive%22%20font-size%3D%2230%22%20fill%3D%22%23243b53%22%3E(r%20%E2%88%92%202)(r%20%E2%88%92%203)%20%3D%200%3C%2Ftext%3E%0A%20%20%20%20%20%20%20%20%20%20%20%20%20%20%20%20%3Ctext%20x%3D%2290%22%20y%3D%22285%22%20font-family%3D%22cursive%22%20font-size%3D%2230%22%20fill%3D%22%23243b53%22%3Er%E2%82%81%20%3D%202%2C%20%20r%E2%82%82%20%3D%203%3C%2Ftext%3E%0A%20%20%20%20%20%20%20%20%20%20%20%20%20%20%20%20%3Ctext%20x%3D%2290%22%20y%3D%22355%22%20font-family%3D%22cursive%22%20font-size%3D%2230%22%20fill%3D%22%23243b53%22%3Ey%20%3D%20C%E2%82%81e%C2%B2%CB%A3%20%2B%20C%E2%82%82e%C2%B3%CB%A3%3C%2Ftext%3E%0A%20%20%20%20%20%20%20%20%20%20%20%20%20%20%20%20%3Cpath%20d%3D%22M88%20410%20C260%20385%20420%20430%20660%20402%22%20fill%3D%22none%22%20stroke%3D%22%23b54b4b%22%20stroke-width%3D%224%22%2F%3E%0A%20%20%20%20%20%20%20%20%20%20%20%20%20%20%20%20%3Ctext%20x%3D%2290%22%20y%3D%22500%22%20font-family%3D%22cursive%22%20font-size%3D%2226%22%20fill%3D%22%23b54b4b%22%3Echeck%20initial%20conditions%3C%2Ftext%3E%0A%20%20%20%20%20%20%20%20%20%20%20%20%3C%2Fsvg%3E%0A%20%20%20%20%20%20%20%20",
  },
  {
    chapter: "Chapter 1",
    reference: "Exercise 1.1, question 2",
    title: "Repeated root",
    prompt:
      "Solve the following homogeneous differential equation.\n\nIdentify the repeated root and give the general solution.",
    equation: "y'' - 2y' + y = 0",
    solutionEquation: "r^2 - 2r + 1 = 0 \\\\\n(r - 1)^2 = 0 \\\\\nr = 1 \\\\\ny = (C_1 + C_2x)e^x",
    notes:
      "The characteristic polynomial is a perfect square. For a repeated root, multiply the second solution by $x$ so the two solutions stay linearly independent.\n\nA repeated root $r$ gives $y = (C_1 + C_2x)e^{rx}$.",
    photo: "",
  },
  {
    chapter: "Chapter 1",
    reference: "Exercise 1.1, question 3",
    title: "Complex conjugate roots",
    prompt:
      "Solve the following homogeneous differential equation.\n\nWrite the real-valued general solution.",
    equation: "y'' + 4y' + 13y = 0",
    solutionEquation:
      "r^2 + 4r + 13 = 0 \\\\\nr = \\frac{-4 \\pm \\sqrt{16 - 52}}{2} = -2 \\pm 3i \\\\\ny = e^{-2x}(C_1\\cos 3x + C_2\\sin 3x)",
    notes:
      "The roots are a complex conjugate pair. The real solution is an exponential envelope multiplied by sine and cosine terms.\n\nFor roots $\\alpha \\pm \\beta i$, use $y = e^{\\alpha x}(C_1\\cos \\beta x + C_2\\sin \\beta x)$.",
    photo: "",
  },
  {
    chapter: "Chapter 1",
    reference: "Exercise 1.2, question 4",
    title: "Initial-value problem",
    prompt:
      "Solve the initial-value problem.\n\nFind the particular solution satisfying both initial conditions.",
    equation: "y'' - 3y' + 2y = 0,\\quad y(0)=4,\\quad y'(0)=5",
    solutionEquation:
      "r^2 - 3r + 2 = (r - 1)(r - 2) = 0 \\\\\ny = C_1e^x + C_2e^{2x} \\\\\ny' = C_1e^x + 2C_2e^{2x} \\\\\ny(0) = C_1 + C_2 = 4 \\\\\ny'(0) = C_1 + 2C_2 = 5 \\\\\nC_1 = 3,\\quad C_2 = 1 \\\\\ny = 3e^x + e^{2x}",
    notes:
      "Find the general solution first; it has two arbitrary constants. Differentiate it, substitute the initial conditions, then solve the resulting 2 by 2 linear system.\n\nInitial conditions determine the constants, not the characteristic roots.",
    photo: "",
  },
  {
    chapter: "Chapter 2",
    reference: "Exercise 2.1, question 7",
    title: "Undetermined coefficients",
    prompt:
      "Find a general solution of the nonhomogeneous equation.\n\nFind the complementary and particular solutions.",
    equation: "y'' - 3y' + 2y = e^{4x}",
    solutionEquation:
      "y_c = C_1e^x + C_2e^{2x} \\\\\ny_p = Ae^{4x},\\quad y_p' = 4Ae^{4x},\\quad y_p'' = 16Ae^{4x} \\\\\n(16A - 12A + 2A)e^{4x} = e^{4x} \\\\\n6A = 1 \\\\\nA = \\frac{1}{6} \\\\\ny = C_1e^x + C_2e^{2x} + \\frac{1}{6}e^{4x}",
    notes:
      "The complementary solution comes from the associated homogeneous equation. Since $e^{4x}$ is not part of it, try a particular solution of the form $Ae^{4x}$.\n\nChoose the trial form from the forcing term, then check whether resonance means multiplying by $x$.",
    photo: "",
  },
  {
    chapter: "Chapter 2",
    reference: "Exercise 2.1, question 8",
    title: "Resonance",
    prompt:
      "Find a particular solution of the forced equation.\n\nExplain why the first trial form must be modified.",
    equation: "y'' - 3y' + 2y = e^x",
    solutionEquation:
      "y_c = C_1e^x + C_2e^{2x} \\\\\ny_p = Axe^x \\\\\ny_p' = A(1 + x)e^x \\\\\ny_p'' = A(2 + x)e^x \\\\\n\\big[A(2 + x) - 3A(1 + x) + 2Ax\\big]e^x = e^x \\\\\n-A = 1 \\\\\nA = -1 \\\\\ny = C_1e^x + C_2e^{2x} - xe^x",
    notes:
      "The forcing term $e^x$ already appears in the complementary solution, so the usual trial $Ae^x$ would duplicate a homogeneous solution. Multiply by $x$ and try $Axe^x$.\n\nResonance happens when the forcing term overlaps the complementary solution.",
    photo: "",
  },
  {
    chapter: "Chapter 3",
    reference: "Exercise 3.1, question 2",
    title: "Cauchy–Euler equation",
    prompt: "Solve the Cauchy–Euler equation.\n\nUse a power-law trial solution $y = x^m$.",
    equation: "x^2y'' - 3xy' + 4y = 0,\\quad x > 0",
    solutionEquation:
      "y = x^m,\\quad y' = mx^{m-1},\\quad y'' = m(m-1)x^{m-2} \\\\\nm(m-1) - 3m + 4 = 0 \\\\\nm^2 - 4m + 4 = 0 \\\\\n(m - 2)^2 = 0 \\\\\nm = 2 \\\\\ny = C_1x^2 + C_2x^2\\ln x",
    notes:
      "Substituting $x^m$ turns the differential equation into an algebraic equation for $m$. The repeated root gives a logarithmic second solution.\n\nCauchy–Euler equations use powers of $x$ instead of exponentials of $x$.",
    photo: "",
  },
  {
    chapter: "Chapter 4",
    reference: "Exercise 4.2, question 5",
    title: "Laplace-transform setup",
    prompt:
      "Use the Laplace transform to solve the initial-value problem.\n\nFind $y(t)$ and state the transform identity used for $y''$.",
    equation: "y'' + 4y = 8,\\quad y(0)=1,\\quad y'(0)=0",
    solutionEquation:
      "\\mathcal{L}\\{y''\\} = s^2Y - sy(0) - y'(0) = s^2Y - s \\\\\n(s^2Y - s) + 4Y = \\frac{8}{s} \\\\\nY(s) = \\frac{s}{s^2+4} + \\frac{8}{s(s^2+4)} \\\\\n\\frac{8}{s(s^2+4)} = \\frac{2}{s} - \\frac{2s}{s^2+4} \\\\\nY(s) = \\frac{2}{s} - \\frac{s}{s^2+4} \\\\\ny(t) = 2 - \\cos 2t",
    notes:
      "Transform both sides, substitute the initial conditions and solve for $Y(s)$. Split the second term with partial fractions, then take the inverse transform.\n\nThe initial conditions enter through $\\mathcal{L}\\{y''\\} = s^2Y(s) - sy(0) - y'(0)$. Check: $y(0) = 2 - 1 = 1$ and $y'(0) = 0$.",
    photo: "",
  },
];
