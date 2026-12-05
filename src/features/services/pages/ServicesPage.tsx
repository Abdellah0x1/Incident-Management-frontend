import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { servicesApi } from '../api/servicesApi';
import { Pagination } from '@/shared/components/Pagination';

export function ServicesPage() {
  const [page, setPage] = useState(0);
  const { data, isLoading } = useQuery({
    queryKey: ['services', page],
    queryFn: () => servicesApi.getAll({ page, size: 20 }),
  });

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-slate-900">Services</h1>
      <div className="rounded-lg border border-slate-200 bg-white p-4">
        {isLoading ? (
          <p className="text-sm text-slate-500">Loading services...</p>
        ) : (
          <ul className="divide-y divide-slate-200">
            {data?.content.map((service) => (
              <li key={service.id} className="flex items-center justify-between py-3 text-sm">
                <div>
                  <p className="font-semibold text-slate-900">{service.title}</p>
                  <p className="text-slate-500">{service.description}</p>
                </div>
                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
                  {service.status}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
      {data && (
        <Pagination
          page={data.page}
          totalPages={data.totalPages}
          totalElements={data.totalElements}
          onPageChange={setPage}
        />
      )}
    </div>
  );
}
