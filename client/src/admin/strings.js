// Every word on the dashboard, as key: [English, Arabic]. {name} marks a value filled in at run time.
export const strings = {
  // general
  doc_title: ['COFFEECUP Admin', 'لوحة تحكم COFFEECUP'], admin: ['Admin', 'لوحة التحكم'], loading: ['Loading…', 'جارٍ التحميل…'],
  retry: ['Try again', 'أعد المحاولة'], close: ['Close', 'إغلاق'], cancel: ['Cancel', 'إلغاء'], save: ['Save', 'حفظ'], saving: ['Saving…', 'جارٍ الحفظ…'],
  saved: ['Saved.', 'تم الحفظ.'], delete: ['Delete', 'حذف'], remove: ['Remove', 'إزالة'], add: ['Add', 'أضف'], default: ['Default', 'افتراضي'],
  none: ['none', 'لا يوجد'], never: ['Never', 'أبدًا'], on: ['On', 'مفعّل'], off: ['Off', 'متوقف'], active: ['Active', 'نشط'], you: ['you', 'أنت'],
  demo: ['demo', 'تجريبي'], show: ['Show', 'إظهار'], hide: ['Hide', 'إخفاء'], lang_switch: ['Switch language to Arabic', 'التبديل إلى الإنجليزية'],
  could_not_load: ['Could not load:', 'تعذّر التحميل:'], sections: ['Dashboard sections', 'أقسام لوحة التحكم'], nothing_yet: ['Nothing here yet.', 'لا يوجد شيء هنا بعد.'],
  fill_in: ['Fill in', 'املأ الحقل'], enter_number: ['Enter a valid number', 'أدخل رقمًا صحيحًا'], phone: ['Phone', 'الهاتف'], address: ['Address', 'العنوان'],
  email: ['Email', 'البريد الإلكتروني'], password: ['Password', 'كلمة السر'],

  // sign in
  signin_title: ['Staff sign in', 'دخول الموظفين'], signin: ['Sign in', 'دخول'], signing_in: ['Signing in…', 'جارٍ الدخول…'], signout: ['Sign out', 'خروج'],
  no_staff_access: ['This account does not have staff access.', 'هذا الحساب لا يملك صلاحية الموظفين.'],
  paused_banner: ['Orders are paused. Customers cannot place orders until you turn them back on in Settings.', 'استقبال الطلبات متوقف. لن يستطيع الزبائن إرسال طلبات حتى تعيد تفعيله من الإعدادات.'],

  // tabs
  t_ov: ['Overview', 'نظرة عامة'], t_od: ['Orders', 'الطلبات'], t_pr: ['Products', 'المنتجات'], t_cu: ['Customers', 'الزبائن'], t_ct: ['Categories', 'الفئات'],
  t_dc: ['Discounts', 'الخصومات'], t_st: ['Settings', 'الإعدادات'], t_sf: ['Staff', 'الموظفون'], t_nl: ['Subscribers', 'المشتركون'],

  // statuses and labels
  st_new: ['New', 'جديد'], st_confirmed: ['Confirmed', 'مؤكد'], st_preparing: ['Preparing', 'قيد التحضير'], st_ready: ['Ready', 'جاهز'],
  st_out_for_delivery: ['Out for delivery', 'في الطريق'], st_completed: ['Completed', 'مكتمل'], st_cancelled: ['Cancelled', 'ملغي'],
  type_pickup: ['Pickup', 'استلام'], type_delivery: ['Delivery', 'توصيل'],
  pm_cash: ['cash', 'نقدًا'], pm_online: ['online', 'إلكتروني'], ps_pending: ['pending', 'قيد الانتظار'], ps_paid: ['paid', 'مدفوع'], ps_failed: ['failed', 'فشل'], ps_refunded: ['refunded', 'مسترجع'],
  role_admin: ['Admin', 'مدير'], role_staff: ['Staff', 'موظف'], dt_percent: ['Percent', 'نسبة مئوية'], dt_fixed: ['Fixed amount (JD)', 'مبلغ ثابت (د.أ)'],

  // table headers
  c_order: ['Order', 'الطلب'], c_customer: ['Customer', 'الزبون'], c_type: ['Type', 'النوع'], c_status: ['Status', 'الحالة'], c_total: ['Total', 'المجموع'],
  c_placed: ['Placed', 'وقت الطلب'], c_image: ['Image', 'الصورة'], c_product: ['Product', 'المنتج'], c_category: ['Category', 'الفئة'], c_price: ['Price', 'السعر'],
  c_stock: ['Stock', 'المخزون'], c_orders: ['Orders', 'الطلبات'], c_spent: ['Spent', 'المصروف'], c_last_order: ['Last order', 'آخر طلب'], c_order_no: ['Order', 'الترتيب'],
  c_code: ['Code', 'الرمز'], c_discount: ['Discount', 'الخصم'], c_min_order: ['Minimum order', 'الحد الأدنى للطلب'], c_used: ['Used', 'مرات الاستخدام'],
  c_expires: ['Expires', 'ينتهي'], c_staff: ['Person', 'الشخص'], c_role: ['Role', 'الصلاحية'], c_last_sign_in: ['Last sign in', 'آخر دخول'], c_actions: ['Actions', 'إجراءات'],
  c_subscribed: ['Subscribed', 'تاريخ الاشتراك'],

  // overview
  s_total: ['Total orders', 'إجمالي الطلبات'], s_today: ["Today's orders", 'طلبات اليوم'], s_revenue: ['Revenue (not cancelled)', 'الإيرادات (بدون الملغي)'],
  s_avg: ['Average order', 'متوسط الطلب'], s_pending: ['Pending', 'قيد التنفيذ'], revenue_14: ['Revenue, last 14 days', 'الإيرادات آخر 14 يومًا'],
  revenue_14_label: ['Revenue per day for the last 14 days', 'الإيراد اليومي لآخر 14 يومًا'], popular: ['Popular products', 'المنتجات الأكثر طلبًا'],
  no_orders_yet: ['No orders yet.', 'لا توجد طلبات بعد.'], low_stock: ['Low stock', 'مخزون منخفض'], nothing_low: ['Nothing is running low.', 'لا شيء ينفد.'],
  left_warn: ['{n} left, warning at {w}', 'المتبقي {n}، التنبيه عند {w}'], recent: ['Recent orders', 'آخر الطلبات'], based_on_1000: ['Based on the latest 1000 orders.', 'بناءً على آخر 1000 طلب.'],

  // orders
  all_statuses: ['All statuses', 'كل الحالات'], search_orders: ['Search reference, name or phone', 'ابحث بالرقم أو الاسم أو الهاتف'], from_date: ['From date', 'من تاريخ'],
  no_orders: ['No orders found.', 'لا توجد طلبات.'], order: ['Order', 'الطلب'], demo_order: ['demo order', 'طلب تجريبي'], customer_note: ['Customer note', 'ملاحظة الزبون'],
  subtotal: ['Subtotal', 'المجموع الفرعي'], discount: ['Discount', 'الخصم'], delivery_fee: ['Delivery', 'التوصيل'], tax_included: ['Tax included', 'شامل الضريبة'],
  payment: ['Payment', 'الدفع'], mark_paid: ['Mark cash as paid', 'تأكيد دفع النقد'], update_status: ['Update status', 'تحديث الحالة'], notes: ['Internal notes', 'ملاحظات داخلية'],
  no_notes: ['No notes yet.', 'لا توجد ملاحظات بعد.'], add_note: ['Add a note (staff only)', 'أضف ملاحظة (للموظفين فقط)'], history: ['History', 'السجل'],

  // products
  search_products: ['Search products', 'ابحث في المنتجات'], add_product: ['Add product', 'إضافة منتج'], new_product: ['New product', 'منتج جديد'], edit_product: ['Edit product', 'تعديل المنتج'],
  no_products: ['No products found.', 'لا توجد منتجات.'], available: ['Available', 'متوفر'], unavailable: ['Unavailable', 'غير متوفر'], low: ['Low', 'منخفض'], not_tracked: ['Not tracked', 'غير متتبَّع'],
  f_name_en: ['Name (English)', 'الاسم (إنجليزي)'], f_name_ar: ['Name (Arabic)', 'الاسم (عربي)'], f_desc_en: ['Description (English)', 'الوصف (إنجليزي)'], f_desc_ar: ['Description (Arabic)', 'الوصف (عربي)'],
  f_price: ['Base price (JD)', 'السعر الأساسي (د.أ)'], f_sort: ['Sort order', 'ترتيب العرض'], f_image: ['Image', 'الصورة'], image_preview: ['Product image preview', 'معاينة صورة المنتج'],
  no_image: ['No image', 'لا توجد صورة'], image_rules: ['JPG, PNG or WebP, up to 2 MB.', 'JPG أو PNG أو WebP، حتى 2 ميغابايت.'], undo_image: ['Use the current image', 'إلغاء الصورة الجديدة'],
  remove_image: ['Remove image', 'إزالة الصورة'], undo_remove: ['Keep the image', 'إبقاء الصورة'], f_available: ['Available to order', 'متوفر للطلب'], f_track: ['Track stock for this product', 'تتبّع مخزون هذا المنتج'],
  f_qty: ['Stock quantity', 'كمية المخزون'], f_low: ['Low stock warning at', 'التنبيه عند انخفاض المخزون إلى'], save_first: ['Save first, then add sizes and options.', 'احفظ أولًا ثم أضف الأحجام والخيارات.'],
  confirm_delete_product: ['Delete this product? Past orders keep their names and prices.', 'حذف هذا المنتج؟ الطلبات السابقة تحتفظ بأسمائها وأسعارها.'],
  sizes_options: ['Sizes and options', 'الأحجام والخيارات'], sizes: ['Sizes', 'الأحجام'], no_sizes: ['No sizes.', 'لا توجد أحجام.'], add_size: ['Add size', 'إضافة حجم'],
  option_groups: ['Option groups (milk, extra shots, sweetness…)', 'مجموعات الخيارات (الحليب، جرعات إضافية، السكر…)'], no_groups: ['No option groups.', 'لا توجد مجموعات خيارات.'],
  add_group: ['Add option group', 'إضافة مجموعة خيارات'], add_option: ['Add option', 'إضافة خيار'], remove_group: ['Remove group', 'إزالة المجموعة'],
  group_en: ['Group name (English)', 'اسم المجموعة (إنجليزي)'], group_ar: ['Group name (Arabic)', 'اسم المجموعة (عربي)'], opt_en: ['Option (English)', 'الخيار (إنجليزي)'], opt_ar: ['Option (Arabic)', 'الخيار (عربي)'],
  selection: ['Selection', 'طريقة الاختيار'], pick_one: ['Pick one', 'اختيار واحد'], pick_several: ['Pick several', 'عدة خيارات'], required: ['Required', 'إلزامي'], extra_price: ['Extra price (JD)', 'سعر إضافي (د.أ)'],
  opts_help: ['The price on each line is added to the base price. Pick one: customers choose a single option. Pick several: they can tick any, for example toppings.', 'السعر في كل سطر يُضاف إلى السعر الأساسي. اختيار واحد: يختار الزبون خيارًا واحدًا. عدة خيارات: يمكنه تحديد أكثر من خيار مثل الإضافات.'],
  save_sizes: ['Save sizes and options', 'حفظ الأحجام والخيارات'], back_to_product: ['Back to product', 'العودة للمنتج'],

  // customers
  search_customers: ['Search customers', 'ابحث في الزبائن'], no_customers: ['No customers found.', 'لا يوجد زبائن.'], saved_addresses: ['Saved addresses', 'العناوين المحفوظة'],
  no_addresses: ['No saved addresses.', 'لا توجد عناوين محفوظة.'], order_history: ['Order history', 'سجل الطلبات'],

  // categories and discounts
  add_category: ['Add category', 'إضافة فئة'], edit_category: ['Edit category', 'تعديل الفئة'], confirm_delete_category: ['Delete this category?', 'حذف هذه الفئة؟'],
  f_cat_active: ['Active (shown on the menu)', 'نشطة (تظهر في القائمة)'], move_up: ['Move up', 'تحريك للأعلى'], move_down: ['Move down', 'تحريك للأسفل'],
  add_discount: ['Add discount code', 'إضافة رمز خصم'], edit_discount: ['Edit discount code', 'تعديل رمز الخصم'], confirm_delete_discount: ['Delete this discount code?', 'حذف رمز الخصم هذا؟'],
  f_code: ['Code (3 to 32 characters)', 'الرمز (من 3 إلى 32 حرفًا)'], f_type: ['Type', 'النوع'], f_value: ['Value (percent, or JD)', 'القيمة (نسبة أو د.أ)'], f_min_order: ['Minimum order (JD)', 'الحد الأدنى للطلب (د.أ)'],
  f_expires: ['Expires at the end of', 'ينتهي في نهاية يوم'], f_max_uses: ['Max uses (empty means unlimited)', 'أقصى استخدام (فارغ = بلا حد)'], f_active: ['Active', 'نشط'],

  // settings
  save_settings: ['Save settings', 'حفظ الإعدادات'], sec_intake: ['Order intake', 'استقبال الطلبات'],
  intake_note: ['Stop taking orders when the kitchen is overwhelmed or the shop is closed. The preparation time is shown to customers.', 'أوقف استقبال الطلبات عند الضغط أو الإغلاق. يظهر وقت التحضير للزبائن.'],
  f_accepting: ['Accept new orders', 'استقبال الطلبات الجديدة'], f_prep: ['Preparation time (minutes)', 'وقت التحضير (دقائق)'],
  f_paused_en: ['Message when paused (English)', 'رسالة التوقف (إنجليزي)'], f_paused_ar: ['Message when paused (Arabic)', 'رسالة التوقف (عربي)'],
  intake_off_warning: ['Orders will be refused after you save. A banner stays at the top of this dashboard while orders are paused.', 'سيتم رفض الطلبات بعد الحفظ. يبقى شريط تنبيه أعلى اللوحة طالما الاستقبال متوقف.'],
  sec_ordering: ['Pickup and delivery', 'الاستلام والتوصيل'], f_pickup: ['Pickup enabled', 'الاستلام مفعّل'], f_delivery: ['Delivery enabled', 'التوصيل مفعّل'],
  f_fee: ['Delivery fee (JD)', 'رسوم التوصيل (د.أ)'], f_dmin: ['Delivery minimum order (JD)', 'الحد الأدنى لطلب التوصيل (د.أ)'],
  sec_tax: ['Tax', 'الضريبة'], f_tax_rate: ['Tax rate (%)', 'نسبة الضريبة (%)'], f_tax_incl: ['Prices already include tax', 'الأسعار شاملة الضريبة'],
  sec_payments: ['Payments', 'الدفع'], f_online: ['Accept online payment', 'قبول الدفع الإلكتروني'],
  pay_on_server: ['Payment gateway connected on the server: {p}.', 'بوابة الدفع المتصلة بالخادم: {p}.'],
  pay_not_connected: ['No payment gateway is connected on the server, so online payment stays off.', 'لا توجد بوابة دفع متصلة بالخادم، لذلك يبقى الدفع الإلكتروني متوقفًا.'],
  pay_explain: ['Turn this on only after you have tested a payment in the gateway sandbox. Cash on pickup or delivery always works. Currency is JOD.', 'فعّله فقط بعد تجربة دفعة في بيئة الاختبار للبوابة. الدفع نقدًا عند الاستلام أو التوصيل يعمل دائمًا. العملة دينار أردني.'],
  sec_store: ['Store details', 'بيانات المتجر'], f_brand: ['Brand name', 'اسم العلامة'], f_opens: ['Opens', 'يفتح'], f_closes: ['Closes', 'يغلق'],
  sec_story: ['Brand story', 'قصة العلامة'], story_note: ['Shown in the About section of the shop. Leave empty to use the default text.', 'تظهر في قسم "عن المقهى" بالمتجر. اتركها فارغة لاستخدام النص الافتراضي.'],
  f_story_title_en: ['Title (English)', 'العنوان (إنجليزي)'], f_story_title_ar: ['Title (Arabic)', 'العنوان (عربي)'], f_story_body_en: ['Story (English)', 'القصة (إنجليزي)'], f_story_body_ar: ['Story (Arabic)', 'القصة (عربي)'],

  // staff
  staff_setup_title: ['Creating staff logins is not set up yet.', 'إنشاء حسابات الموظفين غير مفعّل بعد.'],
  staff_setup_body: ['Add SUPABASE_SERVICE_ROLE_KEY to the Environment on Render (the secret key from Supabase, Project Settings, API) and redeploy. It stays on the server and never reaches the browser.', 'أضف SUPABASE_SERVICE_ROLE_KEY في Environment على Render (المفتاح السري من Supabase، إعدادات المشروع ثم API) ثم أعد النشر. يبقى على الخادم ولا يصل للمتصفح.'],
  add_staff: ['Add a staff member', 'إضافة موظف'], f_full_name: ['Full name', 'الاسم الكامل'], f_temp_password: ['Temporary password', 'كلمة سر مؤقتة'],
  password_help: ['At least 12 characters. Give it to the person privately; they can change it after signing in.', '12 حرفًا على الأقل. سلّمها للشخص بشكل خاص، ويمكنه تغييرها بعد الدخول.'],
  generate_password: ['Generate a password', 'توليد كلمة سر'], create_account: ['Create account', 'إنشاء الحساب'], staff_added: ['Account created.', 'تم إنشاء الحساب.'],
  staff_removed: ['Access removed.', 'تمت إزالة الصلاحية.'], remove_access: ['Remove access', 'إزالة الصلاحية'], confirm_remove_staff: ['Remove staff access for {e}? Their login is kept.', 'إزالة صلاحية {e}؟ يبقى حسابه موجودًا.'],
  roles_explain: ['Staff can see orders and customers, change order status, add notes, mark cash paid and update stock. Admins can also manage products, categories, discounts, settings, staff and subscribers.', 'الموظف يرى الطلبات والزبائن ويغيّر الحالة ويضيف ملاحظات ويؤكد دفع النقد ويحدّث المخزون. المدير يدير أيضًا المنتجات والفئات والخصومات والإعدادات والموظفين والمشتركين.'],

  // subscribers
  nl_note: ['Emails are sent from an email tool of your choice. Export the CSV and upload it there; each row has an unsubscribe link that must be put in every email.', 'تُرسل الرسائل من أداة بريد تختارها. صدّر ملف CSV وارفعه هناك؛ كل صف فيه رابط إلغاء اشتراك يجب وضعه في كل رسالة.'],
  sub_counts: ['{a} active of {n} total', '{a} نشط من أصل {n}'], only_active: ['Active only', 'النشطون فقط'], all_subs: ['Everyone', 'الجميع'], search_email: ['Search email', 'ابحث بالبريد'],
  export_csv: ['Export active (CSV)', 'تصدير النشطين (CSV)'], copy_emails: ['Copy all emails', 'نسخ كل البريد'], csv_done: ['Exported {n} subscribers.', 'تم تصدير {n} مشترك.'],
  copied: ['Copied {n} emails.', 'تم نسخ {n} بريدًا.'], copy_failed: ['Could not copy. Use the CSV export instead.', 'تعذّر النسخ. استخدم تصدير CSV بدلًا منه.'],
  unsubscribed_on: ['Unsubscribed {d}', 'ألغى الاشتراك {d}'], no_subscribers: ['No subscribers found.', 'لا يوجد مشتركون.'],
  confirm_delete_subscriber: ['Delete {e} from the list?', 'حذف {e} من القائمة؟'],

  // errors (e_<code> is also used for codes returned by the database and the server)
  e_generic: ['Something went wrong. Try again.', 'حدث خطأ. حاول مرة أخرى.'], e_network: ['Could not reach the server. Check the connection.', 'تعذّر الوصول إلى الخادم. تحقق من الاتصال.'],
  e_session: ['Your session expired. Sign in again.', 'انتهت الجلسة. سجّل الدخول من جديد.'], e_login: ['Wrong email or password.', 'البريد أو كلمة السر غير صحيحة.'],
  e_rls: ['You are not allowed to do this.', 'ليس لديك صلاحية لهذا الإجراء.'], e_fk: ['This item is still in use (for example a category that still has products), so it cannot be deleted.', 'هذا العنصر ما زال مستخدمًا (مثل فئة فيها منتجات) لذلك لا يمكن حذفه.'],
  e_dup: ['That value already exists.', 'هذه القيمة موجودة مسبقًا.'], e_check: ['One of the values is not allowed (for example a percent above 100, or a code shorter than 3 characters).', 'إحدى القيم غير مسموحة (مثل نسبة فوق 100 أو رمز أقصر من 3 أحرف).'],
  e_order_closed: ['This order is closed. Completed and cancelled orders cannot change status.', 'هذا الطلب مغلق. لا يمكن تغيير حالة الطلبات المكتملة أو الملغاة.'],
  e_image_type: ['The image must be JPG, PNG or WebP.', 'يجب أن تكون الصورة JPG أو PNG أو WebP.'], e_image_big: ['The image is larger than 2 MB.', 'حجم الصورة أكبر من 2 ميغابايت.'],
  e_names: ['Enter the name in English and Arabic.', 'أدخل الاسم بالإنجليزية والعربية.'], e_category: ['Choose a category first.', 'اختر فئة أولًا.'], e_price: ['Enter a valid price.', 'أدخل سعرًا صحيحًا.'],
  e_stock: ['Could not update the stock.', 'تعذّر تحديث المخزون.'], e_set_delivery: ['Enter valid delivery amounts.', 'أدخل مبالغ توصيل صحيحة.'], e_set_tax: ['The tax rate must be between 0 and 100.', 'يجب أن تكون نسبة الضريبة بين 0 و100.'],
  e_set_brand: ['Enter the brand name.', 'أدخل اسم العلامة.'], e_set_prep: ['Preparation time must be between 0 and 240 minutes.', 'يجب أن يكون وقت التحضير بين 0 و240 دقيقة.'],
  e_opt_names: ['Every size, group and option needs a name in English and Arabic.', 'كل حجم ومجموعة وخيار يحتاج اسمًا بالإنجليزية والعربية.'], e_opt_negative: ['Extra prices cannot be negative.', 'لا يمكن أن يكون السعر الإضافي سالبًا.'],
  e_opt_defaults: ['Only one default is allowed in each list.', 'يُسمح بخيار افتراضي واحد فقط في كل قائمة.'], e_opt_required_multi: ['A required "Pick several" group needs one default option.', 'مجموعة "عدة خيارات" الإلزامية تحتاج خيارًا افتراضيًا واحدًا.'],
  e_not_signed_in: ['Sign in again.', 'سجّل الدخول من جديد.'], e_not_admin: ['Only admins can do this.', 'هذا الإجراء للمدراء فقط.'],
  e_service_key_missing: ['The server has no service key yet. Add SUPABASE_SERVICE_ROLE_KEY on Render.', 'الخادم لا يملك المفتاح السري بعد. أضف SUPABASE_SERVICE_ROLE_KEY على Render.'],
  e_email_exists: ['An account with this email already exists.', 'يوجد حساب بهذا البريد مسبقًا.'], e_weak_password: ['The password must be at least 12 characters.', 'يجب ألا تقل كلمة السر عن 12 حرفًا.'],
  e_invalid_email: ['Enter a valid email address.', 'أدخل بريدًا إلكترونيًا صحيحًا.'], e_invalid_role: ['Choose a role.', 'اختر الصلاحية.'],
  e_last_admin: ['There must be at least one admin. Make someone else an admin first.', 'يجب أن يبقى مدير واحد على الأقل. اجعل شخصًا آخر مديرًا أولًا.'],
  e_self_change: ['You cannot change or remove your own access.', 'لا يمكنك تعديل صلاحيتك أو إزالتها.'], e_could_not_create: ['Could not create the account.', 'تعذّر إنشاء الحساب.'],
  e_role_failed: ['The role could not be saved.', 'تعذّر حفظ الصلاحية.'], e_not_found: ['Not found.', 'غير موجود.'], e_database_unavailable: ['The database is not reachable right now.', 'قاعدة البيانات غير متاحة حاليًا.'],
  e_invalid_request: ['The request was not valid.', 'الطلب غير صالح.'], e_rate_limit_exceeded: ['Too many requests. Wait a minute.', 'طلبات كثيرة. انتظر دقيقة.'],
};
