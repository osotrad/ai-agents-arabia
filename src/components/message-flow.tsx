/** A sample workflow, read from right to left like the surrounding copy. */
export function MessageFlow() {
  return (
    <svg
      viewBox="0 0 496 260"
      role="img"
      aria-label="وكيل يفرز الرسائل الواردة إلى طلبات شراء وطلبات دعم فني"
      className="mx-auto mt-4 max-h-40 w-full md:mt-0 md:max-h-64"
    >
      <defs>
        <pattern id="flow-grid" width="16" height="16" patternUnits="userSpaceOnUse">
          <circle cx="2" cy="2" r="1" fill="#2b494b" />
        </pattern>
      </defs>
      <rect width="496" height="260" fill="url(#flow-grid)" />
      <g fill="none" stroke="#37c7b6" strokeWidth="2">
        <path d="M417 122H261M210 122H174Q155 122 155 100V69Q155 54 139 54H99M155 95V184Q155 198 139 198H98" />
        <path d="M315 117l-6 5 6 5M135 49l-6 5 6 5M135 193l-6 5 6 5" />
      </g>
      <circle cx="155" cy="122" r="5" fill="#7bfce2" />
      <g fill="#11232a" stroke="#3d686a">
        <rect x="370" y="84" width="86" height="76" rx="16" />
        <rect x="15" y="28" width="102" height="51" rx="12" />
        <rect x="15" y="172" width="102" height="51" rx="12" />
      </g>
      <g stroke="#8ee4e0" strokeWidth="2.6" fill="none">
        <rect x="393" y="109" width="40" height="26" rx="4" />
        <path d="M394 111L413 124 432 111" />
      </g>
      <rect x="192" y="66" width="112" height="112" rx="27" stroke="#2ccbb9" fill="#173a3e" />
      <rect x="202" y="76" width="92" height="92" rx="21" fill="#3ae0c5" />
      <path d="M248 89Q250 119 281 122Q250 125 248 155Q245 125 215 122Q245 119 248 89" fill="#0e3739" />
      <g fontSize="18" fontWeight="600" textAnchor="middle" fill="currentColor">
        <text x="414" y="190">رسالة واردة</text>
        <text x="248" y="207">وكيل الفرز</text>
        <text x="66" y="60">دعم فنّي</text>
        <text x="66" y="204">طلب شراء</text>
      </g>
    </svg>
  );
}
