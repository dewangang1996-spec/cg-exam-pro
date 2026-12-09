const addTest = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);

    const fullPayload: Record<string, any> = {
      title: title.trim(),
      category: cat,
      duration_minutes: Number(dur),
      total_marks: Number(marks),
      negative_marking: Number(neg),
      is_paid: paid,
      is_published: true,
    };

    const workingPayload: Record<string, any> = { ...fullPayload };
    const skippedColumns: string[] = [];

    let created: any = null;
    let error: any = null;

    for (let attempt = 0; attempt < 10; attempt++) {
      const res = await supabase
        .from('tests')
        .insert([workingPayload])
        .select()
        .single();

      created = res.data;
      error = res.error;

      if (!error) break;

      const missingColMatch = error.message.match(
        /Could not find the '([^']+)' column/i
      );
      if (
        missingColMatch &&
        missingColMatch[1] &&
        missingColMatch[1] in workingPayload
      ) {
        skippedColumns.push(missingColMatch[1]);
        delete workingPayload[missingColMatch[1]];
      } else {
        break;
      }
    }

    setBusy(false);
    if (error) {
      notify('टेस्ट बनाने में त्रुटि: ' + error.message);
      return;
    }

    setTitle('');
    setPaid(false);
    await fetchAll();
    if (created?.id) {
      setTid(created.id);
    }

    if (skippedColumns.length > 0) {
      notify(
        `टेस्ट बन गया! (ध्यान दें: DB में '${skippedColumns.join(
          ', '
        )}' कॉलम नहीं था, इसलिए Supabase में SQL चलाकर उसे भी जोड़ लें ताकि कोई फ़ील्ड अधूरा न रहे।)`
      );
    } else {
      notify(
        paid
          ? 'Paid टेस्ट पूरे डेटा के साथ जुड़ गया और चुन लिया गया है!'
          : 'Free टेस्ट पूरे डेटा के साथ जुड़ गया और चुन लिया गया है!'
      );
    }
  };
